import type { OpenCodeClient } from "@opencode/client"
import { modelKey, type FleetState, type MsgRecord, type ServerEntry } from "./cache"
import { MAX_SESSIONS, MESSAGE_PAGE_SIZE, SESSION_PAGE_SIZE, WALK_CONCURRENCY } from "./shared"

export interface CollectResult {
  entry: ServerEntry
  /** Set when the walk hit errors; the entry keeps its last successful snapshot. */
  error?: string
}

/**
 * Walk one server and fold its data into a fresh `ServerEntry`. Never throws:
 * a failure becomes `error` on the entry, and the last successful snapshot stays.
 *
 * Unchanged sessions (their `time.updated` has not moved since the last walk)
 * are kept from the cache; changed ones are rewalked whole and replace their
 * cache, so a session's records are always exactly one walk's result.
 */
export async function collectServer(
  state: FleetState,
  serverId: string,
  client: OpenCodeClient,
): Promise<CollectResult> {
  const prev: ServerEntry = state.servers[serverId] ?? {
    name: serverId,
    url: "",
    collectedAt: 0,
    contexts: {},
    sessions: {},
  }
  let entry: ServerEntry = { ...prev }
  const errors: string[] = []

  // Context limits from the provider catalog, for the fill buckets.
  try {
    const models = await client.model.list()
    const contexts: Record<string, number> = { ...entry.contexts }
    for (const m of models.data) {
      const limit = m.limit?.context
      if (typeof limit === "number" && limit > 0) {
        contexts[`${m.providerID}/${m.modelID}`] = limit
        // Some catalogs key models by their full id; store both shapes.
        if (m.id !== m.modelID) contexts[`${m.providerID}/${m.id}`] = limit
      }
    }
    entry = { ...entry, contexts }
  } catch {
    // No catalog: buckets stay against whatever limits are already known.
  }

  // Session ids, newest first, capped. Subagent sessions (with a parentID)
  // are included: their messages live in their own session and their usage
  // is real fleet usage; the parent's message list does not repeat them.
  const ids: string[] = []
  try {
    let cursor: string | undefined
    outer: while (ids.length < MAX_SESSIONS) {
      const page = await client.session.list({
        limit: Math.min(SESSION_PAGE_SIZE, MAX_SESSIONS - ids.length),
        ...(cursor === undefined ? {} : { cursor }),
        archived: false,
      })
      for (const s of page.data) {
        ids.push(s.id)
        if (ids.length >= MAX_SESSIONS) break outer
      }
      const next = page.cursor.next
      if (next === undefined || next === null) break
      cursor = next
    }
  } catch (err) {
    return { entry: fail(prev, err), error: message(err) }
  }

  // Collect unchanged sessions from cache, rewalk changed ones, in batches.
  const sessions = new Map(Object.entries(prev.sessions))
  let walked = 0
  const queue = [...ids]
  while (queue.length > 0) {
    const batch = queue.splice(0, WALK_CONCURRENCY)
    await Promise.all(
      batch.map(async (id) => {
        const known = sessions.get(id)
        try {
          const info = await client.session.get({ sessionID: id })
          const updated = info.time?.updated ?? 0
          if (known !== undefined && known.hw >= updated && known.msgs.length > 0) {
            return // unchanged since the last walk
          }
          const msgs = await walkMessages(client, id)
          sessions.set(id, { title: info.title ?? "", hw: Math.max(updated, known?.hw ?? 0), msgs })
          walked += 1
        } catch (err) {
          errors.push(`${id}: ${message(err)}`)
        }
      }),
    )
  }

  if (errors.length > 0) {
    const error = `${walked} walked, ${errors.length} failed (${errors[0]})`
    return { entry: { ...prev, error }, error }
  }
  entry = {
    ...entry,
    sessions: Object.fromEntries(sessions),
    collectedAt: Date.now(),
    error: undefined,
  }
  return { entry }
}

/** Every assistant message of a session, paginated; only the fields stats need. */
async function walkMessages(client: OpenCodeClient, sessionID: string): Promise<MsgRecord[]> {
  const out: MsgRecord[] = []
  let cursor: string | undefined
  for (;;) {
    const page = await client.message.list({
      sessionID,
      type: "assistant",
      limit: MESSAGE_PAGE_SIZE,
      ...(cursor === undefined ? {} : { cursor }),
    })
    for (const msg of page.data) {
      if (msg.type !== "assistant") continue
      const t = msg.tokens
      out.push({
        id: msg.id,
        mk: modelKey(msg.model),
        c: msg.time.created,
        ...(msg.time.firstToken !== undefined ? { ft: msg.time.firstToken } : {}),
        ...(msg.time.completed !== undefined ? { cm: msg.time.completed } : {}),
        i: t?.input ?? 0,
        o: t?.output ?? 0,
        r: t?.reasoning ?? 0,
        cr: t?.cache?.read ?? 0,
        cw: t?.cache?.write ?? 0,
      })
    }
    const next = page.cursor.next
    if (next === undefined || next === null) break
    cursor = next
  }
  return out
}

function fail(entry: ServerEntry, err: unknown): ServerEntry {
  return { ...entry, error: message(err) }
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}
