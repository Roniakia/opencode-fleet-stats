import assert from "node:assert/strict"
import { test } from "node:test"
import type { FleetCtx } from "../src/gui/definition"
import { dashboardCopy } from "../src/gui/views/copy"
import { formatters } from "../src/gui/views/format"

const copy: Record<string, string> = { unknown: "—", ...dashboardCopy }
const context = (locale: string) => ({
  locale: { locale: () => locale },
  t: (key: string, params: Record<string, unknown> = {}) => (copy[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, key) => String(params[key])),
}) as unknown as FleetCtx

test("formats tokens compactly, unknown speed honestly, and runtime in catalogued units", () => {
  const fmt = formatters(context("en"))
  assert.equal(fmt.tokens(1200), "1.2K")
  assert.equal(fmt.tokens(1020000000), "1.02B")
  assert.equal(fmt.speed(undefined), "—")
  assert.equal(fmt.speed(42.14), "42.1 tok/s")
  assert.equal(fmt.duration((2 * 60 + 14) * 60000), "2h 14m")
})

test("numeric separators follow the host locale", () => {
  const fmt = formatters(context("de"))
  assert.equal(fmt.number(1234.5), "1.234,5")
  assert.equal(fmt.speed(42.1), "42,1 tok/s")
  assert.equal(fmt.percent(0.625), "62,5 %")
})
