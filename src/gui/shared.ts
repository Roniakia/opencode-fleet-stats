/** Settings tab id of the dashboard; also the argument of `ctx.layout.settings`. */
export const PAGE_ID = "fleet-stats"

/**
 * Window global the main process calls to open the dashboard, from the native
 * View menu item. Registered by the window setup, removed on teardown.
 */
export const BRIDGE_GLOBAL = "__opencodeFleetStatsOpen"

/** Walk caps, to keep a huge history from stalling the first collect. */
export const MAX_SESSIONS = 500
export const SESSION_PAGE_SIZE = 200
export const MESSAGE_PAGE_SIZE = 200
export const WALK_CONCURRENCY = 6

/** Context limit assumed for models missing from the provider catalog. */
export const FALLBACK_CONTEXT_LIMIT = 128_000
