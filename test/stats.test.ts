import assert from "node:assert/strict"
import { test } from "node:test"
import { contextBucket, emptyStat, speedOf } from "../src/gui/cache"
import type { FleetState, MsgRecord, ServerEntry } from "../src/gui/cache"
import { dashboardData, dayStart, filterModels, tokenTotal } from "../src/gui/stats"

const now = new Date(2026, 11, 16, 15).getTime()
const msg = (overrides: Partial<MsgRecord> = {}): MsgRecord => ({
  id: "m", mk: "provider/model", c: now - 10_000, ft: now - 8_000, cm: now,
  i: 100, o: 80, r: 5, cr: 200, cw: 30, ...overrides,
})
const entry = (messages: MsgRecord[]): ServerEntry => ({
  name: "Server", url: "http://example.test", collectedAt: now, contexts: {},
  sessions: { s: { title: "Test", hw: now, msgs: messages } },
})
const fleet: FleetState = { v: 1, servers: {
  local: entry([msg()]),
  remote: entry([msg({ id: "m2", o: 40, ft: now - 2_000 }), msg({ id: "m3", mk: "other/model", i: 30, o: 20 })]),
} }

test("folds full model keys across servers without mixing identical display names", () => {
  const data = dashboardData(fleet, now)
  assert.equal(data.models.length, 2)
  assert.equal(data.models.find((m) => m.key === "provider/model")?.servers.length, 2)
  assert.equal(data.sessions, 2)
  assert.equal(data.messages, 3)
  assert.equal(tokenTotal(data.stat), 370)
  assert.equal(data.stat.cacheRead, 600) // Not included in the token total.
  assert.equal(data.stat.runtimeMs, 30_000)
})

test("speed uses summed generation windows, not averaged per-server speeds", () => {
  const model = dashboardData(fleet, now).models.find((m) => m.key === "provider/model")!
  assert.equal(model.stat.genMs, 10_000)
  assert.equal(speedOf(model.stat), 12)
})

test("untimed output counts toward usage but cannot inflate speed across servers", () => {
  const data = dashboardData({ v: 1, servers: {
    local: entry([msg(), msg({ ft: now })]),
    remote: entry([msg({ ft: undefined }), msg({ cm: undefined }), msg({ ft: now + 1 })]),
  } }, now)
  assert.equal(data.stat.output, 400)
  assert.equal(speedOf(data.stat), 10)
  assert.equal(speedOf(filterModels(data.models, "", "", "speed")[0].stat), 10)
  assert.equal(speedOf(data.servers.remote.stat), undefined)
})

test("zero and absent generation time remain unknown", () => {
  assert.equal(speedOf(emptyStat()), undefined)
  assert.equal(speedOf(dashboardData({ v: 1, servers: { a: entry([msg({ ft: undefined })]) } }, now).stat), undefined)
})

test("daily series has 14 local calendar boundaries and real message tokens", () => {
  const data = dashboardData(fleet, now)
  assert.equal(data.days.length, 14)
  assert.equal(data.days[13].date, dayStart(now))
  assert.equal(data.days[13].input, 230)
  assert.equal(data.days[13].output, 140)
  assert.equal(data.days[13].messages, 3)
  assert.equal(data.days[0].messages, 0) // Missing records, not evidence of zero usage.
})

test("daily series excludes older, future and invalid timestamps but all-history totals retain them", () => {
  const data = dashboardData({ v: 1, servers: { a: entry([
    msg({ c: now - 30 * 86400_000 }), msg({ c: now + 86400_000 }), msg({ c: Number.NaN }), msg(),
  ]) } }, now)
  assert.equal(data.messages, 4)
  assert.equal(data.days.reduce((n, d) => n + d.messages, 0), 1)
})

test("calendar sequence survives a DST change without duplicate dates", () => {
  const old = process.env.TZ
  process.env.TZ = "America/New_York"
  try {
    const data = dashboardData({ v: 1, servers: {} }, new Date(2026, 2, 10, 12).getTime())
    assert.equal(new Set(data.days.map((d) => d.date)).size, 14)
    assert.equal(data.days[11].date + 23 * 3600_000, data.days[12].date)
  } finally { if (old === undefined) delete process.env.TZ; else process.env.TZ = old }
})

test("server filter refolds model stats only; query matches full keys", () => {
  const data = dashboardData(fleet, now)
  const models = filterModels(data.models, "remote", "PROVIDER/", "tokens")
  assert.equal(models.length, 1)
  assert.equal(models[0].stat.output, 40)
  assert.equal(models[0].servers.length, 1)
  assert.equal(data.models.find((m) => m.key === "provider/model")?.stat.output, 120)
  assert.equal(filterModels(data.models, "", "missing", "tokens").length, 0)
})

test("sort is deterministic, and unknown speed sorts last", () => {
  const data = dashboardData({ v: 1, servers: { a: entry([
    msg({ mk: "a/slow", o: 10 }), msg({ mk: "a/fast", o: 100 }), msg({ mk: "a/unknown", o: 500, ft: undefined }),
  ]) } }, now)
  assert.deepEqual(filterModels(data.models, "", "", "speed").map((m) => m.key), ["a/fast", "a/slow", "a/unknown"])
  assert.equal(filterModels(data.models, "", "", "tokens")[0].key, "a/unknown")
})

test("one model and 24 model long tails are not truncated by aggregation", () => {
  const data = dashboardData({ v: 1, servers: {
    one: entry([msg()]),
    many: entry(Array.from({ length: 24 }, (_, i) => msg({ mk: `tail/model-${i}` }))),
  } }, now)
  assert.equal(Object.keys(data.servers.one.models).length, 1)
  assert.equal(Object.keys(data.servers.many.models).length, 24)
  assert.equal(filterModels(data.models, "many", "", "runtime").length, 24)
})

test("context buckets use their actual boundaries and retain catalog fallback behavior", () => {
  assert.deepEqual([0, 25, 50, 75, 100].map((n) => contextBucket(n, 100)), [0, 1, 2, 3, 3])
  assert.equal(contextBucket(10, undefined), -1)
  const data = dashboardData({ v: 1, servers: { a: entry([msg({ i: 100_000, cr: 0, cw: 0 })]) } }, now)
  assert.equal(data.servers.a.buckets[3].requests, 1)
})

test("fold does not mutate retained snapshots", () => {
  const before = JSON.stringify(fleet)
  dashboardData(fleet, now)
  assert.equal(JSON.stringify(fleet), before)
})
