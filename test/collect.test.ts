import assert from "node:assert/strict"
import { test } from "node:test"
import type { OpenCodeClient } from "@opencode/client"
import type { FleetState, ServerEntry } from "../src/gui/cache"
import { collectServer } from "../src/gui/collect"

const prev: ServerEntry = {
  name: "Home", url: "http://home.test", collectedAt: 123,
  contexts: { "provider/model": 1000 },
  sessions: { old: { title: "Old", hw: 1, msgs: [{ id: "m", mk: "provider/model", c: 1, i: 10, o: 5, cr: 0, cw: 0, r: 0 }] } },
}
const state: FleetState = { v: 1, servers: { home: prev } }
function client(overrides: { listFails?: boolean; messageFails?: boolean } = {}): OpenCodeClient {
  return {
    model: { list: async () => ({ data: [{ providerID: "provider", modelID: "model", id: "model", limit: { context: 2000 } }] }) },
    session: {
      list: async () => { if (overrides.listFails) throw new Error("offline"); return { data: [{ id: "new" }], cursor: {} } },
      get: async () => ({ title: "New", time: { updated: 500 } }),
    },
    message: { list: async () => {
      if (overrides.messageFails) throw new Error("walk failed")
      return { data: [{ id: "new-msg", type: "assistant", model: { providerID: "provider", id: "model" }, time: { created: 1, firstToken: 2, completed: 3 }, tokens: { input: 20, output: 10 } }], cursor: {} }
    } },
  } as unknown as OpenCodeClient
}

test("failed server listing preserves timestamp, sessions and context snapshot", async () => {
  const result = await collectServer(state, "home", client({ listFails: true }))
  assert.equal(result.entry.collectedAt, 123)
  assert.deepEqual(result.entry.sessions, prev.sessions)
  assert.deepEqual(result.entry.contexts, prev.contexts)
  assert.equal(result.entry.error, "offline")
})

test("partial message walk fails atomically without advancing last-success time", async () => {
  const result = await collectServer(state, "home", client({ messageFails: true }))
  assert.equal(result.entry.collectedAt, 123)
  assert.deepEqual(result.entry.sessions, prev.sessions)
  assert.deepEqual(result.entry.contexts, prev.contexts)
  assert.match(result.entry.error!, /walk failed/)
})

test("successful walk replaces snapshot and clears an earlier error", async () => {
  const result = await collectServer({ ...state, servers: { home: { ...prev, error: "previous failure" } } }, "home", client())
  assert.ok(result.entry.collectedAt > 123)
  assert.equal(result.entry.error, undefined)
  assert.equal(result.entry.contexts["provider/model"], 2000)
  assert.equal(result.entry.sessions.new.msgs[0].o, 10)
  assert.equal(prev.collectedAt, 123)
})

test("first unsuccessful walk stays never-collected", async () => {
  const result = await collectServer({ v: 1, servers: {} }, "new", client({ messageFails: true }))
  assert.equal(result.entry.collectedAt, 0)
  assert.deepEqual(result.entry.sessions, {})
})
