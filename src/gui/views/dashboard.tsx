import { createEffect, createMemo, createSignal, createUniqueId, For, Index, onCleanup, onMount, Show } from "solid-js"
import type { Accessor, JSX } from "solid-js"
import type { Stat } from "../cache"
import { speedOf } from "../cache"
import type { FleetCtx } from "../definition"
import { PAGE_ID } from "../shared"
import { dashboardData, dayStart, filterModels, tokenTotal } from "../stats"
import type { DayUsage, ModelSort, ModelUsage } from "../stats"
import { formatters } from "./format"

export interface DashboardProps {
  ctx: FleetCtx
  collecting: Accessor<boolean>
  onRefresh: (force?: boolean) => void
}

export function Dashboard(props: DashboardProps) {
  const { ctx } = props
  const fmt = formatters(ctx)
  const [now, setNow] = createSignal(Date.now())
  const today = createMemo(() => dayStart(now()))
  const fleet = () => ctx.stores.fleet.value
  const data = createMemo(() => dashboardData(fleet(), today()))
  // Cached, no-longer-connected machines remain visible beside their retained totals.
  const ids = createMemo(() => [...new Set([...ctx.servers.list(), ...Object.keys(fleet().servers)])])
  const online = () => ids().filter((id) => ctx.servers.get(id)?.connected).length
  const errors = () => ids().filter((id) => ctx.servers.get(id)?.connected && fleet().servers[id]?.error).length
  const hasSnapshot = () => Object.values(fleet().servers).some((entry) => entry.collectedAt > 0)
  const busy = () => props.collecting()

  onMount(() => {
    props.onRefresh(false)
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    onCleanup(() => clearInterval(timer))
  })

  return (
    <div class="fleet-dashboard">
      <ctx.ui.SettingsLayout title={ctx.t("page.title")} description={ctx.t("page.description")} actions={
        <ctx.ui.Button variant="ghost" icon="outline-rotate-clockwise" disabled={busy()} busy={busy()} onClick={() => props.onRefresh(true)}>
          {ctx.t(busy() ? "collecting" : "refresh")}
        </ctx.ui.Button>
      }>
        <Show when={hasSnapshot()} fallback={
          <ctx.ui.SettingsSection title={ctx.t("overall")} footer={ctx.t("empty.note")}>
            <div class="fleet-empty">
              <h3>{ctx.t("empty.title")}</h3>
              <p>{ctx.t(ids().length ? "empty.body" : "empty.noServers")}</p>
              <ctx.ui.Button disabled={busy() || !online()} busy={busy()} onClick={() => props.onRefresh(true)}>
                {ctx.t(busy() ? "collecting" : "empty.action")}
              </ctx.ui.Button>
            </div>
          </ctx.ui.SettingsSection>
        }>
          <ctx.ui.SettingsSection title={ctx.t("overall")} footer={
            <span>{ctx.t("fleet.scope")} {ctx.t("fleet.limit")}</span>
          }>
            <div class="fleet-scope">{ctx.t("scope")}</div>
            <div class="fleet-metrics" aria-label={ctx.t("scope")}>
              <Metric title={ctx.t("tokens")} value={fmt.tokens(tokenTotal(data().stat))} note={ctx.t("tokens.split", { input: fmt.tokens(data().stat.input), output: fmt.tokens(data().stat.output) })} />
              <Metric title={ctx.t("avgSpeed")} value={<Speed ctx={ctx} stat={data().stat} />} note={ctx.t("speed.note")} />
              <Metric title={ctx.t("runtime")} value={fmt.duration(data().stat.runtimeMs)} note={ctx.t("runtime.note")} />
            </div>
            <ctx.ui.SettingsRow id={PAGE_ID} title={<span class="fleet-status"><Dot />{ctx.t("fleet.connectivity", { online: fmt.number(online()), total: fmt.number(ids().length) })}</span>}>
              <span class="fleet-meta">{ctx.t("fleet.counts", { sessions: fmt.number(data().sessions), messages: fmt.number(data().messages) })}</span>
            </ctx.ui.SettingsRow>
            <div class="fleet-notice" role="status">
              {busy() ? ctx.t("fleet.collecting") : [
                ids().length !== online() ? ctx.plural("fleet.saved.offline", ids().length - online(), { value: fmt.number(ids().length - online()) }) : "",
                errors() ? ctx.plural("fleet.saved.errors", errors(), { value: fmt.number(errors()) }) : "",
              ].filter(Boolean).join(" ") || ctx.t("fleet.current")}
            </div>
          </ctx.ui.SettingsSection>
          <Show when={data().messages > 0} fallback={
            <ctx.ui.SettingsSection title={ctx.t("analytics")}><div class="fleet-empty"><p>{ctx.t("empty.noMessages")}</p></div></ctx.ui.SettingsSection>
          }>
            <Activity ctx={ctx} days={data().days} stat={data().stat} />
            <Models ctx={ctx} models={data().models} ids={ids()} />
          </Show>
        </Show>
        <Show when={ids().length}><h2 class="fleet-servers-heading">{ctx.t("servers")}</h2></Show>
        <For each={ids()}>{(id) => <ServerSection ctx={ctx} id={id} totals={data().servers[id]} now={now()} />}</For>
        <p class="fleet-footnote">{ctx.t("footer")}</p>
      </ctx.ui.SettingsLayout>
    </div>
  )
}

function Metric(props: { title: string; value: JSX.Element; note: string }) {
  return <div class="fleet-metric"><span class="fleet-metric-label">{props.title}</span><strong class="fleet-metric-value">{props.value}</strong><span class="fleet-metric-note">{props.note}</span></div>
}

function Speed(props: { ctx: FleetCtx; stat: Stat; table?: boolean }) {
  const fmt = formatters(props.ctx)
  const value = () => speedOf(props.stat)
  return <Show when={value() !== undefined} fallback={props.ctx.t("unknown")}>
    <span classList={{ "fleet-speed-table": props.table }}>
      {fmt.number(value()!, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
      <span class="fleet-speed-unit"> {props.ctx.t("speed.unit")}</span>
    </span>
  </Show>
}

function Dot(props: { offline?: boolean }) {
  return <span class="fleet-dot" classList={{ "fleet-dot-offline": props.offline }} aria-hidden="true" />
}

function Bar(props: { value: number; max: number; color?: string; class?: string }) {
  return <svg class={`fleet-bar ${props.class ?? ""}`} viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
    <rect class="fleet-bar-track" width="100" height="4" rx="2" />
    <rect width={Math.min(100, Math.max(0, props.max > 0 ? props.value / props.max * 100 : 0))} height="4" rx="2" fill={props.color ?? "currentColor"} />
  </svg>
}

function Activity(props: { ctx: FleetCtx; days: DayUsage[]; stat: Stat }) {
  const { ctx } = props
  const fmt = formatters(ctx)
  const uid = createUniqueId()
  const [selected, setSelected] = createSignal(13)
  const day = () => props.days[selected()]
  const max = () => Math.max(1, ...props.days.map((d) => d.input + d.output))
  const counterMax = () => Math.max(1, props.stat.input, props.stat.output, props.stat.cacheRead, props.stat.cacheWrite, props.stat.reasoning)
  const nodes: SVGGElement[] = []
  const choose = (index: number, focus = false) => {
    setSelected(index)
    if (focus) nodes[index]?.focus()
  }
  const keydown = (event: KeyboardEvent, index: number) => {
    const next = event.key === "ArrowRight" ? (index + 1) % 14
      : event.key === "ArrowLeft" ? (index + 13) % 14
      : event.key === "Home" ? 0 : event.key === "End" ? 13
      : event.key === "Enter" || event.key === " " ? index : undefined
    if (next === undefined) return
    event.preventDefault()
    choose(next, true)
  }
  const counter = (key: "input" | "output" | "cacheRead" | "cacheWrite" | "reasoning", label: string, color: string) => (
    <div class="fleet-counter">
      <div class="fleet-counter-label"><span>{ctx.t(label)}</span><strong>{fmt.tokens(props.stat[key])}</strong></div>
      <Bar value={props.stat[key]} max={counterMax()} color={color} />
    </div>
  )
  return <ctx.ui.SettingsSection title={ctx.t("analytics")}>
    <div class="fleet-analytics">
      <div class="fleet-trend">
        <div class="fleet-chart-heading">
          <div><h3>{ctx.t("activity")}</h3><p class="fleet-caption">{ctx.t("activity.dates", { start: fmt.date(props.days[0].date), end: fmt.date(props.days[13].date) })}</p></div>
          <div class="fleet-legend"><span><i class="fleet-swatch" />{ctx.t("tokensIn")}</span><span><i class="fleet-swatch fleet-swatch-output" />{ctx.t("tokensOut")}</span></div>
        </div>
        <div class="fleet-chart">
          <div class="fleet-y-axis" aria-hidden="true"><span>{fmt.tokens(max())}</span><span>{fmt.tokens(max() / 2)}</span><span>{fmt.number(0)}</span></div>
          <svg viewBox="0 0 700 156" preserveAspectRatio="none" role="group" aria-label={ctx.t("activity.hint")}>
            <For each={[1, 78, 155]}>{(y) => <line x1="0" x2="700" y1={y} y2={y} stroke="var(--fleet-line)" />}</For>
            <Index each={props.days}>{(d, index) => {
              const height = () => (d().input + d().output) / max() * 150
              const output = () => d().output / max() * 150
              return <g ref={(el) => { nodes[index] = el }} class="fleet-day" role="button" tabindex={selected() === index ? 0 : -1}
                aria-pressed={selected() === index} aria-controls={`${uid}-inspector`}
                aria-label={d().messages ? ctx.t("activity.day", { date: fmt.date(d().date), input: fmt.number(d().input), output: fmt.number(d().output) }) : ctx.t("activity.noRecordsLabel", { date: fmt.date(d().date) })}
                onClick={() => choose(index)} onKeyDown={(event) => keydown(event, index)}>
                <rect class="fleet-day-highlight" x={index * 50 + 2} width="46" height="155" rx="4" />
                <Show when={d().messages} fallback={<line x1={index * 50 + 12} x2={index * 50 + 38} y1="150" y2="150" stroke="currentColor" stroke-dasharray="3 3" />}>
                  <rect x={index * 50 + 12} y={155 - height()} width="26" height={height() - output()} rx="2" fill="var(--fleet-accent)" />
                  <rect x={index * 50 + 12} y={155 - output()} width="26" height={output()} fill="var(--fleet-output)" />
                </Show>
              </g>
            }}</Index>
          </svg>
        </div>
        <div class="fleet-axis"><span>{fmt.date(props.days[0].date)}</span><span>{fmt.date(props.days[6].date)}</span><span>{fmt.date(props.days[13].date)}</span></div>
        <div class="fleet-inspector" id={`${uid}-inspector`} aria-live="polite">
          <strong>{fmt.date(day().date)}</strong>
          <Show when={day().messages} fallback={<span>{ctx.t("activity.noRecords")}</span>}>
            <span>{ctx.t("tokensIn")}: {fmt.tokens(day().input)}</span><span>{ctx.t("tokensOut")}: {fmt.tokens(day().output)}</span><strong>{fmt.tokens(day().input + day().output)}</strong>
          </Show>
        </div>
        <details class="fleet-error"><summary>{ctx.t("activity.values")}</summary>
          <table class="fleet-table"><thead><tr><th scope="col">{ctx.t("activity.date")}</th><th scope="col">{ctx.t("tokensIn")}</th><th scope="col">{ctx.t("tokensOut")}</th></tr></thead>
            <tbody><For each={props.days}>{(d) => <tr><td>{fmt.date(d.date)}</td><td>{d.messages ? fmt.number(d.input) : ctx.t("unknown")}</td><td>{d.messages ? fmt.number(d.output) : ctx.t("unknown")}</td></tr>}</For></tbody>
          </table>
        </details>
      </div>
      <div class="fleet-accounting">
        <h3>{ctx.t("accounting")}</h3><span class="fleet-caption">{ctx.t("scope")}</span>
        <div class="fleet-counter-group">{counter("input", "tokensIn", "var(--fleet-accent)")}{counter("output", "tokensOut", "var(--fleet-output)")}</div>
        <div class="fleet-counter-group">{counter("cacheRead", "cacheRead", "var(--fleet-accent)")}{counter("cacheWrite", "cacheWrite", "var(--fleet-accent)")}{counter("reasoning", "reasoning", "var(--fleet-output)")}</div>
        <p class="fleet-caption">{ctx.t("accounting.note")}</p><p class="fleet-caption">{ctx.t("accounting.requests", { count: fmt.tokens(props.stat.requests) })}</p>
      </div>
    </div>
    <p class="fleet-chart-note">{ctx.t("activity.note")} {ctx.t("accounting.overlap")}</p>
  </ctx.ui.SettingsSection>
}

function Models(props: { ctx: FleetCtx; models: ModelUsage[]; ids: string[] }) {
  const { ctx } = props
  const fmt = formatters(ctx)
  const [server, setServer] = createSignal("")
  const [query, setQuery] = createSignal("")
  const [sort, setSort] = createSignal<ModelSort>("tokens")
  const [expanded, setExpanded] = createSignal(false)
  const [selected, setSelected] = createSignal<string>()
  const items = createMemo(() => filterModels(props.models, server(), query(), sort()))
  const shown = createMemo(() => expanded() ? items() : items().slice(0, 5))
  const visible = createMemo(() => new Map(shown().map((model) => [model.key, model])))
  const maximum = () => Math.max(1, ...items().map((m) => tokenTotal(m.stat)))
  const name = (id: string) => ctx.servers.get(id)?.name ?? ctx.stores.fleet.value.servers[id]?.name ?? id
  const online = (id: string) => !!ctx.servers.get(id)?.connected
  createEffect(() => {
    const key = selected()
    if (key && !visible().has(key)) setSelected(undefined)
  })
  const reset = () => { setExpanded(false); setSelected(undefined) }
  createEffect(() => {
    if (server() && !props.ids.includes(server())) { setServer(""); reset() }
  })
  return <ctx.ui.SettingsSection title={ctx.t("models.title", { count: fmt.number(items().length) })} footer={ctx.t("models.note")}>
    <div class="fleet-toolbar">
      <div class="fleet-filters">
        <ctx.ui.Select label={ctx.t("models.serverFilter")} value={server()} options={[
          { value: "", label: ctx.t("models.allServers") },
          ...props.ids.map((id) => ({ value: id, label: online(id) ? name(id) : `${name(id)} · ${ctx.t("offline")}` })),
        ]} onChange={(value) => { setServer(value); reset() }} class="fleet-filter-select" />
        <ctx.ui.TextInput type="search" value={query()} label={ctx.t("models.search")} placeholder={ctx.t("models.search")} onInput={(value) => { setQuery(value); reset() }} class="fleet-filter-input" />
      </div>
      <ctx.ui.Select label={ctx.t("models.sort")} value={sort()} options={(["tokens", "speed", "runtime"] as const).map((value) => ({ value, label: ctx.t(`models.sort.${value}`) }))} onChange={(value) => setSort(value)} />
    </div>
    <table class="fleet-table fleet-table-models">
      <thead><tr><th scope="col">{ctx.t("models.model")}</th><th scope="col">{ctx.t("tokens")}</th><th scope="col">{ctx.t("avgSpeed")}</th><th scope="col">{ctx.t("runtime")}</th></tr></thead>
      <tbody><For each={shown().map((model) => model.key)} fallback={<tr><td colspan="4" class="fleet-empty-results">{ctx.t("models.noResults")}</td></tr>}>{(key) => {
        const id = createUniqueId()
        const open = () => selected() === key
        return <Show when={visible().get(key)}>{(model) => <>
          <tr>
            <td><button type="button" class="fleet-model-button" aria-label={ctx.t("models.detailButton", { model: key })}
              aria-expanded={open()} aria-controls={open() ? id : undefined} onClick={() => setSelected(open() ? undefined : key)}>
              <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
              <span>
                <span class="fleet-model-name">{key.slice(key.indexOf("/") + 1)}</span>
                <span class="fleet-model-sub">{key.split("/")[0]} · {model().servers.every((s) => !online(s.id)) ? ctx.t("models.saved") : model().servers.length === 1 ? name(model().servers[0].id) : ctx.plural("models.servers", model().servers.length)}</span>
              </span>
            </button></td>
            <td>{fmt.tokens(tokenTotal(model().stat))}<Bar class="fleet-model-bar" value={tokenTotal(model().stat)} max={maximum()} /></td>
            <td class="fleet-table-speed"><Speed ctx={ctx} stat={model().stat} table /></td><td>{fmt.duration(model().stat.runtimeMs)}</td>
          </tr>
          <Show when={open()}>
            <tr id={id}><td colspan="4" class="fleet-drill">
              <For each={model().servers}>{(record) => <div class="fleet-mini-row"><span>{name(record.id)}{!online(record.id) ? ` · ${ctx.t("models.saved")}` : ""}</span><span>{summary(ctx, record.stat)}</span></div>}</For>
              <StatDetails ctx={ctx} stat={model().stat} />
              <p class="fleet-caption">{ctx.t("generation")}: {fmt.duration(model().stat.genMs)} · {ctx.t("accounting.overlap")}</p>
            </td></tr>
          </Show>
        </>}</Show>
      }}</For></tbody>
    </table>
    <Show when={items().length > 5}><div class="fleet-button-row"><ctx.ui.Button variant="ghost" onClick={() => setExpanded(!expanded())}>{ctx.t(expanded() ? "models.showFewer" : "models.showAll", { count: fmt.number(items().length) })}</ctx.ui.Button></div></Show>
  </ctx.ui.SettingsSection>
}

function StatDetails(props: { ctx: FleetCtx; stat: Stat }) {
  const fmt = formatters(props.ctx)
  const keys = ["input", "output", "reasoning", "cacheRead", "cacheWrite", "requests"] as const
  const labels = ["tokensIn", "tokensOut", "reasoning", "cacheRead", "cacheWrite", "requests"]
  return <dl class="fleet-definition"><For each={keys}>{(key, index) => <div><dt>{props.ctx.t(labels[index()])}</dt><dd>{fmt.tokens(props.stat[key])}</dd></div>}</For></dl>
}

function summary(ctx: FleetCtx, stat: Stat) {
  const fmt = formatters(ctx)
  return ctx.t("server.modelSummary", { tokens: fmt.tokens(tokenTotal(stat)), speed: fmt.speed(speedOf(stat)), runtime: fmt.duration(stat.runtimeMs) })
}

function Context(props: { ctx: FleetCtx; buckets: Stat[] }) {
  const { ctx } = props
  const fmt = formatters(ctx)
  const total = () => props.buckets.reduce((n, bucket) => n + bucket.requests, 0)
  const start = (index: number) => props.buckets.slice(0, index).reduce((n, bucket) => n + bucket.requests, 0) / total() * 1000
  return <div class="fleet-context">
    <div class="fleet-context-heading"><h3>{ctx.t("context")}</h3><span class="fleet-caption">{ctx.t("context.eligible", { count: fmt.tokens(total()) })}</span></div>
    <svg class="fleet-context-meter" viewBox="0 0 1000 9" preserveAspectRatio="none" aria-hidden="true">
      <rect width="1000" height="9" rx="2" class="fleet-bar-track" />
      <Show when={total() > 0}><For each={props.buckets}>{(bucket, index) => <rect x={start(index())} width={Math.max(0, bucket.requests / total() * 1000 - 3)} height="9" rx="2" fill={index() === 3 ? "var(--fleet-warning)" : "currentColor"} opacity={[0.35, 0.6, 1, 1][index()]} />}</For></Show>
    </svg>
    <div class="fleet-buckets"><For each={props.buckets}>{(bucket, index) => <div><span>{ctx.t(`bucket.${index()}`)}</span><strong>{total() ? ctx.t("context.bucket", { percent: fmt.percent(bucket.requests / total()), count: fmt.tokens(bucket.requests) }) : ctx.t("unknown")}</strong></div>}</For></div>
    <p class="fleet-caption">{ctx.t(total() ? "context.note" : "context.empty")}</p>
  </div>
}

function ServerSection(props: { ctx: FleetCtx; id: string; totals: ReturnType<typeof dashboardData>["servers"][string] | undefined; now: number }) {
  const { ctx } = props
  const fmt = formatters(ctx)
  const entry = () => ctx.stores.fleet.value.servers[props.id]
  const ref = () => ctx.servers.get(props.id)
  const offline = () => !ref()?.connected
  const collected = () => (entry()?.collectedAt ?? 0) > 0
  const name = () => ref()?.name ?? entry()?.name ?? props.id
  const url = () => {
    const raw = ref()?.url ?? entry()?.url ?? ""
    try { const url = new URL(raw); url.username = ""; url.password = ""; url.search = ""; url.hash = ""; return url.toString() } catch { return "" }
  }
  const stat = () => props.totals?.stat
  const content = (): JSX.Element => <Show when={props.totals}>{(totals) => <>
    <div class="fleet-server-stats">
      <div><span>{ctx.t("tokens")}</span><strong>{fmt.tokens(tokenTotal(totals().stat))}</strong></div>
      <div><span>{ctx.t("avgSpeed")}</span><strong>{fmt.speed(speedOf(totals().stat))}</strong></div>
      <div><span>{ctx.t("runtime")}</span><strong>{fmt.duration(totals().stat.runtimeMs)}</strong></div>
    </div>
    <Context ctx={ctx} buckets={totals().buckets} />
    <details class="fleet-disclosure"><summary>{ctx.t("server.models", { count: fmt.number(Object.keys(totals().models).length) })}</summary>
      <div class="fleet-mini-list"><For each={Object.entries(totals().models).sort((a, b) => tokenTotal(b[1]) - tokenTotal(a[1]))}>{([key, stat]) => <details>
        <summary class="fleet-mini-row"><span>{key}</span><span>{summary(ctx, stat)}</span></summary>
        <StatDetails ctx={ctx} stat={stat} />
      </details>}</For></div>
    </details>
  </>}</Show>
  return <section aria-label={name()}><ctx.ui.SettingsSection>
    <ctx.ui.SettingsRow title={<span class="fleet-server-name">{name()}<span class="fleet-badge">{ctx.t(ref()?.local || props.id === "sidecar" ? "local" : "remote")}</span></span>} description={<span class="fleet-server-url">{url()}</span>}>
      <div class="fleet-server-status">
        <span class="fleet-status"><Dot offline={offline()} />{ctx.t(offline() ? "offline" : "online")}</span>
        <Show when={entry()?.error && !offline()}><span class="fleet-caption">{ctx.t("collection.failed")}</span></Show>
        <div class="fleet-caption"><Show when={collected()} fallback={ctx.t("collection.never")}>
          <time dateTime={new Date(entry()!.collectedAt).toISOString()} title={fmt.timestamp(entry()!.collectedAt)}>{ctx.t("collected.relative", { age: fmt.age(entry()!.collectedAt, props.now) })}</time>
        </Show></div>
      </div>
    </ctx.ui.SettingsRow>
    <Show when={offline() || entry()?.error}><div class="fleet-alert">
      <p>{ctx.t(offline() ? collected() ? "collection.offlineTitle" : "collection.offlineEmpty" : collected() ? "collection.errorTitle" : "collection.errorEmpty")}</p>
      <p>{ctx.t(offline() ? "collection.offlineNote" : "collection.errorNote")}</p>
      <Show when={entry()?.error}><details class="fleet-error"><summary>{ctx.t("collection.details")}</summary><pre>{entry()?.error}</pre></details></Show>
    </div></Show>
    <Show when={collected() && stat()}>
      <Show when={!offline()} fallback={<details class="fleet-disclosure"><summary>{ctx.t("collection.saved")}</summary>{content()}</details>}>{content()}</Show>
    </Show>
  </ctx.ui.SettingsSection></section>
}
