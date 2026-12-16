import { Plugin } from "@opencode/plugin/gui"
import { i18n, stores } from "./gui/definition"
import { main } from "./gui/main"
import { setup } from "./gui/window"

// The bundle's default export: the declarations plus both setups. The host
// evaluates this file in every window (`setup`) and once in the main process
// (`main`); each setup keeps its own work inside its function, and module
// scope stays side-effect free.
export default Plugin.define({ i18n, stores, setup, main })