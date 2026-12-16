import { defineConfig } from "vite"
import { gui } from "@opencode/plugin/gui/vite"

// The preset compiles Solid JSX, writes one CommonJS bundle to
// dist/gui-experimental.cjs (the `./gui-experimental` export), and keeps the
// app's shared modules, Electron and Node built-ins external.
export default defineConfig({
  plugins: [gui()],
})
