import { MenubarItem, type MainContext } from "@opencode/plugin/gui/main"
import { BRIDGE_GLOBAL } from "./shared"

/**
 * The main-process setup: the native menu item. Runs once, in Electron's main
 * process. It opens the dashboard by calling the bridge global the window
 * setup registers; a window that has not loaded the plugin yet ignores it.
 */
export function main(ctx: MainContext) {
  ctx.add(MenubarItem, {
    menu: "view",
    id: "usage",
    get label() {
      return ctx.t("menu.usage")
    },
    run(window) {
      if (window === undefined) return
      const script = `(function(){var f=globalThis[${JSON.stringify(BRIDGE_GLOBAL)}];if(typeof f==="function")f();})()`
      void window.webContents.executeJavaScript(script).catch(() => {})
    },
  })
}