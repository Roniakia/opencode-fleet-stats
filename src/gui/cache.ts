import { Schema } from "effect"
import { FALLBACK_CONTEXT_LIMIT } from "./shared"

// The stored state, typed straight from its schema so the declared store and
// the app code can never drift apart. Every collected assistant message is
// kept as a short record: no text content, only what the stats need.
//
// The context-fill bucket is NOT stored: it is derived at fold time from the
// server's current context limits, so records re-bucket themselves when a
// catalog refresh teaches the server a model's real limit.

const MsgSchema = Schema.Struct({
  /** Message id. */
  id: Schema.String,
  /** `${providerID}/${modelID}` of the assistant message's model. */
  mk: Schema.String,
  /** `time.created`, epoch ms. */
  c: Schema.Number,
  /** `time.firstToken`, epoch ms, when the message has one. */
  ft: Schema.optional(Schema.Number),
  /** `time.completed`, epoch ms, when the message has one. */
  cm: Schema.optional(Schema.Number),
  /** `tokens.input`. */
  i: Schema.Number,
  /** `tokens.output`. */
  o: Schema.Number,
  /** `tokens.reasoning`. */
  r: Schema.Number,
  /** `tokens.cache.read`. */
  cr: Schema.Number,
  /** `tokens.cache.write`. */
  cw: Schema.Number,
})

const SessionSchema = Schema.Struct({
  title: Schema.String,
  /** High-water mark of `session.time.updated`, epoch ms. */
  hw: Schema.Number,
  msgs: Schema.Array(MsgSchema),
})

const ServerSchema = Schema.Struct({
  name: Schema.String,
  url: Schema.String,
  /** When the last successful walk finished; 0 when never. */
  collectedAt: Schema.Number,
  /** Last failure, for the UI; the last successful data is kept beside it. */
  error: Schema.optional(Schema.String),
  /** `${providerID}/${modelID}` -> context limit, from the provider catalog. */
  contexts: Schema.Record(Schema.String, Schema.Number),
  sessions: Schema.Record(Schema.String, SessionSchema),
})

export const FleetSchema = Schema.Struct({
  v: Schema.Number,
  servers: Schema.Record(Schema.String, ServerSchema),
})

export type MsgRecord = typeof MsgSchema.Type
export type SessionEntry = typeof SessionSchema.Type
export type ServerEntry = typeof ServerSchema.Type
export type FleetState = typeof FleetSchema.Type

export const emptyFleet: FleetState = { v: 1, servers: {} }

/** Aggregated over assistant messages. */
export interface Stat {
  /** Messages that carried tokens. */
  requests: number
  input: number
  output: number
  reasoning: number
  cacheRead: number
  cacheWrite: number
  /** Σ(completed − created): how long models spent on these messages. */
  runtimeMs: number
  /** Σ(completed − firstToken): the generation window behind speed. */
  genMs: number
  /** Output from the same messages as genMs, excluding untimed requests. */
  timedOutput: number
}

/** Context-fill buckets: <25%, 25–50%, 50–75%, ≥75% of the model's limit. */
export const BUCKETS = 4

export function emptyStat(): Stat {
  return {
    requests: 0,
    input: 0,
    output: 0,
    reasoning: 0,
    cacheRead: 0,
    cacheWrite: 0,
    runtimeMs: 0,
    genMs: 0,
    timedOutput: 0,
  }
}

export function addMsg(stat: Stat, m: MsgRecord): void {
  if (m.i > 0 || m.o > 0 || m.r > 0 || m.cr > 0 || m.cw > 0) stat.requests += 1
  stat.input += m.i
  stat.output += m.o
  stat.reasoning += m.r
  stat.cacheRead += m.cr
  stat.cacheWrite += m.cw
  if (m.cm !== undefined) {
    stat.runtimeMs += Math.max(0, m.cm - m.c)
    if (m.ft !== undefined && m.cm > m.ft) {
      stat.genMs += m.cm - m.ft
      stat.timedOutput += m.o
    }
  }
}

export function addStat(target: Stat, src: Stat): void {
  target.requests += src.requests
  target.input += src.input
  target.output += src.output
  target.reasoning += src.reasoning
  target.cacheRead += src.cacheRead
  target.cacheWrite += src.cacheWrite
  target.runtimeMs += src.runtimeMs
  target.genMs += src.genMs
  target.timedOutput += src.timedOutput
}

/** Output tokens per second over the generation window, undefined without one. */
export function speedOf(stat: Stat): number | undefined {
  return stat.genMs > 0 ? (stat.timedOutput / stat.genMs) * 1000 : undefined
}

export function modelKey(model: { providerID: string; id: string }): string {
  return `${model.providerID}/${model.id}`
}

/**
 * Context-fill bucket from the tokens a prompt carried against the model's
 * context limit. Cached reads and writes count towards the fill.
 */
export function contextBucket(tokens: number, limit: number | undefined): number {
  if (limit === undefined || !Number.isFinite(limit) || limit <= 0) return -1
  const fill = tokens / limit
  return fill < 0.25 ? 0 : fill < 0.5 ? 1 : fill < 0.75 ? 2 : 3
}

export interface ServerTotals {
  sessions: number
  messages: number
  stat: Stat
  /** Per model key. */
  models: Record<string, Stat>
  /** Per context-fill bucket, indexed 0..BUCKETS-1; -1-fill messages excluded. */
  buckets: Stat[]
}

export function foldServer(entry: ServerEntry): ServerTotals {
  const stat = emptyStat()
  const models: Record<string, Stat> = {}
  const buckets: Stat[] = Array.from({ length: BUCKETS }, () => emptyStat())
  let sessions = 0
  let messages = 0
  for (const session of Object.values(entry.sessions)) {
    sessions += 1
    for (const m of session.msgs) {
      messages += 1
      addMsg(stat, m)
      const model = (models[m.mk] ??= emptyStat())
      addMsg(model, m)
      const bucket = contextBucket(m.i + m.cr + m.cw, entry.contexts[m.mk] ?? FALLBACK_CONTEXT_LIMIT)
      if (bucket >= 0) addMsg(buckets[bucket], m)
    }
  }
  return { sessions, messages, stat, models, buckets }
}

export interface FleetTotals {
  servers: number
  sessions: number
  messages: number
  stat: Stat
}

export function foldFleet(state: FleetState): FleetTotals {
  const stat = emptyStat()
  let servers = 0
  let sessions = 0
  let messages = 0
  for (const entry of Object.values(state.servers)) {
    servers += 1
    const totals = foldServer(entry)
    sessions += totals.sessions
    messages += totals.messages
    addStat(stat, totals.stat)
  }
  return { servers, sessions, messages, stat }
}