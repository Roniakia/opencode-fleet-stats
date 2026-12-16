import { createSignal, For } from "solid-js"
import { render } from "solid-js/web"
import type { JSX } from "solid-js"
import type { FleetState, MsgRecord, ServerEntry } from "../src/gui/cache"
import type { FleetCtx } from "../src/gui/definition"
import { dashboardCopy } from "../src/gui/views/copy"
import { Dashboard } from "../src/gui/views/dashboard"
import { dashboardStyles } from "../src/gui/views/styles"

// Real Dashboard component and store schema; only the host and server data are mocked.
type Mode = "normal" | "empty" | "collecting" | "error" | "long" | "zero" | "allOffline"
const [mode, setMode] = createSignal<Mode>("normal")
const [busy, setBusy] = createSignal(false)
const [theme, setTheme] = createSignal("light")
// Screenshot mode is development-only and still uses makeFleet's synthetic data.
const screenshot = new URLSearchParams(location.search).get("screenshot")
if (screenshot === "light" || screenshot === "dark") {
  setTheme(screenshot)
  document.documentElement.dataset.theme = screenshot
  document.documentElement.dataset.screenshot = "true"
}
const names = { sidecar: "Sidecar", home: "Remote A", studio: "Remote B" }
const urls = { sidecar: "http://127.0.0.1:12345", home: "https://server-a.example.test", studio: "https://server-b.example.test" }
const [state, setState] = createSignal(makeFleet("normal"))

function records(key: string, input: number, output: number, tps: number, hours: number, count: number, read: number, write: number, reasoning = 0): MsgRecord[] {
  const weights = [8, 13, 9, 16, 6, 3, 14, 18, 11, 15, 20, 7, 17, 12]
  const total = weights.reduce((n, w) => n + w, 0)
  // Four requests per day, with varying context fill; full stats reconcile to targets.
  return weights.flatMap((w, index) => Array.from({ length: 4 }, (_, j) => {
    const date = new Date()
    date.setDate(date.getDate() - 13 + index)
    date.setHours(8 + j * 3, 0, 0, 0)
    const fraction = w / total / 4
    const runtime = hours * 3600_000 * fraction
    const generation = output / tps * 1000 * fraction
    return {
      id: `${key}-${index}-${j}`, mk: key, c: date.getTime(), ft: date.getTime() + runtime - generation,
      cm: date.getTime() + runtime,
      i: Math.round(input * fraction), o: Math.round(output * fraction),
      cr: Math.round(read * fraction), cw: Math.round(write * fraction), r: Math.round(reasoning * fraction),
    }
  }))
}

function makeFleet(mode: Mode): FleetState {
  const rows = [
    records("anthropic/claude-opus-4-5", 4600000, 620000, 43.2, 5.1, 1050, 18200000, 1800000),
    records("openai/gpt-5.2-codex", 3200000, 480000, 58.4, 3.8, 930, 4800000, 0, 180000),
    records("anthropic/claude-haiku-4-5", 850000, 160000, 91.7, 1.1, 720, 2400000, 360000),
  ]
  const home = [
    records("anthropic/claude-opus-4-5", 6900000, 860000, 38.4, 7.5, 1450, 25600000, 2800000),
    records("anthropic/claude-sonnet-4-5", 4100000, 710000, 65.1, 4.7, 1200, 16400000, 1700000),
    records("google/gemini-3-pro", 2600000, 390000, 54.2, 3.2, 980, 3200000, 0, 140000),
    records("openai/gpt-5-mini", 740000, 180000, 102.8, 1.3, 630, 1200000, 0, 70000),
  ]
  if (mode === "long") {
    rows.splice(1)
    for (let i = 0; i < 20; i++) home.push(records(`local/experimental-code-model-${i + 1}`, 40000, 5000, 30, .12, 35, 0, 0))
  }
  const studio = [
    records("deepseek/deepseek-r1", 1100000, 230000, 29.8, 2.9, 510, 900000, 0, 120000),
    records("qwen/qwen3-coder", 620000, 140000, 47.6, 1.4, 430, 700000, 0),
  ]
  const servers: Record<string, ServerEntry> = {}
  for (const [id, messages] of [["sidecar", rows], ["home", home], ["studio", studio]] as const) {
    servers[id] = {
      name: names[id], url: urls[id], collectedAt: mode === "empty" ? 0 : Date.now() - (id === "studio" ? 86400_000 : mode === "error" && id === "home" ? 7200_000 : 120_000),
      contexts: {},
      sessions: mode === "empty" || mode === "zero" ? {} : Object.fromEntries(messages.map((msgs, i) => [`session-${i}`, { title: "", hw: Date.now(), msgs }])),
      ...(mode === "error" && id === "home" ? { error: "History walk failed: request timed out after 30s." } : {}),
    }
  }
  return { v: 1, servers }
}

function changeMode(value: Mode) {
  setMode(value); setState(makeFleet(value)); setBusy(value === "collecting")
}
const copy: Record<string, string> = {
  refresh: "Refresh", collecting: "Collecting…", servers: "Servers", sessions: "Sessions", messages: "Messages",
  requests: "Requests", cacheRead: "Cache read", cacheWrite: "Cache write", reasoning: "Reasoning", runtime: "Model runtime", unknown: "—",
  ...dashboardCopy,
}
const t = (key: string, params: Record<string, unknown> = {}) => (copy[key] ?? key).replace(/\{\{(\w+)\}\}/g, (_, name) => String(params[name] ?? ""))
const ui = {
  SettingsLayout: (props: { title: string; description?: string; actions?: JSX.Element; children: JSX.Element }) => <main class="preview-layout">
    <header class="preview-header"><div><h1>{props.title}</h1><p>{props.description}</p></div><div>{props.actions}</div></header>{props.children}
  </main>,
  SettingsSection: (props: { title?: string; children: JSX.Element; footer?: JSX.Element }) => <div class="preview-section">
    {props.title && <h2>{props.title}</h2>}<div class="preview-list">{props.children}</div>{props.footer && <div class="preview-footer">{props.footer}</div>}
  </div>,
  SettingsRow: (props: { title: JSX.Element; description?: JSX.Element; children?: JSX.Element; id?: string }) => <div class="preview-row" id={props.id}>
    <div><div class="preview-title">{props.title}</div>{props.description && <div class="preview-description">{props.description}</div>}</div><div>{props.children}</div>
  </div>,
  Button: (props: { children: JSX.Element; onClick: () => void; disabled?: boolean; busy?: boolean }) => <button disabled={props.disabled} aria-busy={props.busy} onClick={props.onClick}>{props.children}</button>,
  Select: (props: { label: string; value?: string; options: { value: string; label: string }[]; onChange: (value: string) => void; class?: string }) => <select class={props.class} aria-label={props.label} value={props.value} onChange={(e) => props.onChange(e.currentTarget.value)}><For each={props.options}>{(option) => <option value={option.value}>{option.label}</option>}</For></select>,
  TextInput: (props: { label: string; placeholder?: string; value: string; onInput: (value: string) => void; class?: string }) => <input class={props.class} type="search" value={props.value} placeholder={props.placeholder} aria-label={props.label} onInput={(e) => props.onInput(e.currentTarget.value)} />,
}
const ctx = {
  ui, t, plural: (key: string, count: number, params: Record<string, unknown> = {}) => t(`${key}.${count === 1 ? "one" : "other"}`, { count, ...params }),
  locale: { locale: () => "en" },
  stores: { fleet: { get value() { return state() } } },
  servers: {
    list: () => Object.keys(names),
    get: (id: keyof typeof names) => ({ id, name: names[id], url: urls[id], connected: mode() !== "allOffline" && id !== "studio", local: id === "sidecar" }),
  },
} as unknown as FleetCtx

render(() => <>
  <style>{dashboardStyles}</style>
  <aside class="preview-controls"><span>opencode-fleet-stats / actual SolidJS component · mock host</span><div>
    <label>State<select aria-label="Preview state" value={mode()} onChange={(e) => changeMode(e.currentTarget.value as Mode)}>
      <option value="normal">Fleet overview</option><option value="empty">First collection</option><option value="collecting">Collecting</option><option value="error">Collection error</option><option value="long">Long tail · 24 models</option><option value="zero">No messages</option><option value="allOffline">All offline</option>
    </select></label>
    <label>Theme<select aria-label="Preview theme" value={theme()} onChange={(e) => { setTheme(e.currentTarget.value); document.documentElement.dataset.theme = theme() }}><option value="light">Light</option><option value="dark">Dark</option></select></label>
  </div></aside>
  <Dashboard ctx={ctx} collecting={busy} onRefresh={(force) => {
    if (!force) return
    setBusy(true)
    setTimeout(() => changeMode("normal"), 900)
  }} />
</>, document.querySelector("#root")!)
