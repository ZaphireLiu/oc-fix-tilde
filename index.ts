import { Plugin } from "@opencode/plugin"

// Server-side entrypoint. This plugin only contributes a TUI component, so the
// server part is intentionally empty. Keeping it here makes the directory a
// loadable OpenCode plugin package through package.json exports (`.` and `./tui`).
export default Plugin.define({
  id: "oc-fix-tilde",
  setup() {},
})
