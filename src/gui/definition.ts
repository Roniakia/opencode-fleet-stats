import { Plugin, Store, type Catalog, type SetupContext } from "@opencode/plugin/gui"
import { FleetSchema, emptyFleet } from "./cache"
import { dashboardCopy } from "./views/copy"

/** The plugin's copy. English fills every key other locales lack. */
export const i18n: Catalog = {
  en: {
    titlebar: "Fleet",
    "command.title": "Open Fleet Stats",
    "command.description": "Usage statistics across every connected OpenCode server",
    "menu.usage": "Usage",
    "refresh": "Refresh",
    "collect": "Collect now",
    "collecting": "Collecting…",
    "servers": "Servers",
    "sessions": "Sessions",
    "messages": "Messages",
    "requests": "Requests",
    "cacheRead": "Cache read",
    "cacheWrite": "Cache write",
    "reasoning": "Reasoning",
    "runtime": "Model runtime",
    "perModel": "By model",
    "byContext": "By context fill",
    "neverCollected": "Not collected yet",
    "lastCollected": "Last collected",
    "error": "Error",
    "unknown": "—",
    ...dashboardCopy,
  },
}

/** Window state the host stores for the plugin, by name. */
export const stores = {
  fleet: Store.global(FleetSchema, emptyFleet),
}

/**
 * The declarations without setups, so the setups written apart are typed
 * from it (`FleetCtx`). `src/gui.tsx` composes these with both setups into
 * the definition the bundle exports.
 */
export const declaration = Plugin.define({ i18n, stores })

/** The window context, typed from the declarations. */
export type FleetCtx = SetupContext<typeof declaration>
