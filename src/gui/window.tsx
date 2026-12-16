import { createSignal } from "solid-js"
import { Command, SettingsPage, Style, TitlebarItem } from "@opencode/plugin/gui"
import type { ServerEntry } from "./cache"
import { collectServer } from "./collect"
import type { FleetCtx } from "./definition"
import { BRIDGE_GLOBAL, PAGE_ID } from "./shared"
import { Dashboard } from "./views/dashboard"
import { dashboardStyles } from "./views/styles"

/** Skip an automatic collect when the last one ran within this window. */
const AUTO_REFRESH_MS = 30_000

function blank(serverId: string): ServerEntry {
  return { name: serverId, url: "", collectedAt: 0, contexts: {}, sessions: {} }
}

/**
 * The window setup: contributes the titlebar pill, the palette command, the
 * settings page and the main-process bridge. Runs in every desktop window;
 * module scope stays empty so the main process can evaluate the bundle safely.
 */
export function setup(ctx: FleetCtx) {
  ctx.add(Style, dashboardStyles)
  const fleet = ctx.stores.fleet
  const [collecting, setCollecting] = createSignal(false)
  let lastRun = 0

  async function refresh(force = false): Promise<void> {
    if (collecting()) return
    const now = Date.now()
    if (!force && now - lastRun < AUTO_REFRESH_MS) return
    lastRun = now
    setCollecting(true)
    try {
      const state = fleet.value
      const servers: Record<string, ServerEntry> = { ...state.servers }
      for (const id of ctx.servers.list()) {
        const ref = ctx.servers.get(id)
        const base = servers[id] ?? blank(id)
        if (ref === undefined || !ref.connected) {
          // Offline: keep the last collected data and any last error; the
          // dashboard shows the offline state from the live server ref.
          servers[id] = { ...base, name: ref?.name ?? base.name, url: ref?.url ?? base.url }
          continue
        }
        try {
          const { entry } = await collectServer(state, id, ref.client)
          servers[id] = { ...entry, name: ref.name, url: ref.url }
        } catch (err) {
          servers[id] = { ...base, name: ref.name, url: ref.url, error: err instanceof Error ? err.message : String(err) }
        }
      }
      fleet.set({ ...fleet.value, servers })
    } finally {
      setCollecting(false)
    }
  }

  // Palette command.
  ctx.add(Command, () => ({
    id: "open",
    title: ctx.t("command.title"),
    description: ctx.t("command.description"),
    keywords: "usage stats tokens speed models context servers",
    group: ctx.t("page.title"),
    run: () => ctx.layout.settings(PAGE_ID),
  }))

  // Titlebar pill: opens the dashboard; busy while a collect runs.
  ctx.add(TitlebarItem, () => ({
    id: "stats",
    label: ctx.t("titlebar"),
    icon: "window-analytics" as const,
    busy: collecting(),
    run: () => ctx.layout.settings(PAGE_ID),
  }))

  // The dashboard itself, as a settings page.
  ctx.add(SettingsPage, {
    id: PAGE_ID,
    get title() { return ctx.t("page.title") },
    icon: "window-analytics",
    get entries() { return [
      {
        id: PAGE_ID,
        title: ctx.t("page.title"),
        description: ctx.t("page.description"),
        keywords: "usage stats tokens speed",
      },
    ] },
    render: () => <Dashboard ctx={ctx} collecting={collecting} onRefresh={refresh} />,
  })

  // Bridge for the native menu item: main calls this global in every window.
  const bridge = () => ctx.layout.settings(PAGE_ID)
  ;(globalThis as Record<string, unknown>)[BRIDGE_GLOBAL] = bridge

  return () => {
    delete (globalThis as Record<string, unknown>)[BRIDGE_GLOBAL]
  }
}
