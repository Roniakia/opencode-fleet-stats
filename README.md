# opencode-fleet-stats

A usage dashboard for **OpenCode Desktop V2**. See tokens, generation speed,
runtime and context usage across every server Desktop connects to, including
its local sidecar.

**MIT licensed · no account or additional API key · no telemetry backend**

> Uses OpenCode's **experimental GUI plugin API**, built against
> `@opencode/plugin` 2.5.1. Future Desktop releases may require compatibility
> updates. This is a Desktop GUI plugin, not a terminal/TUI extension.

## What you get

- **Fleet overview:** input + output tokens, generation speed, model runtime,
  server connectivity, session counts and assistant-message counts.
- **Activity & tokens:** a 14-day input/output chart with a keyboard-accessible
  daily inspector, plus separate cache-read, cache-write and reasoning counters.
- **Model comparison:** search, filter by server, sort by tokens/speed/runtime,
  expand the top five and inspect each model's per-server breakdown.
- **Server details:** connection status, collection timestamp, context-fill
  buckets and per-model statistics.
- **Resilient collection:** offline and failed servers retain their last
  successful snapshot without clearing other servers' data.
- Native Settings sections, host light/dark themes and locale-aware formatting.

Open it from **View → Usage**, the **Fleet** titlebar pill, the **Open Fleet
Stats** command or its **Usage** Settings page.

## Screenshots

Both images use **entirely simulated data**, placeholder server addresses and
the actual dashboard component in the development preview. No personal usage,
live server history, credentials or user configuration is shown. Preview host
styling illustrates the layout; the installed app follows your OpenCode theme.
Click an image to view it at full size.

| Light theme | Dark theme |
|---|---|
| [![Light dashboard with simulated usage](docs/screenshots/light.png)](docs/screenshots/light.png) | [![Dark dashboard with simulated usage](docs/screenshots/dark.png)](docs/screenshots/dark.png) |

## Install manually

### Requirements

- OpenCode **Desktop V2** with the experimental GUI plugin API.
- Git and **Node.js 22.12+**; Node.js 24 LTS is recommended.
- Access to the OpenCode servers already configured in Desktop.

Run these commands **on the computer running OpenCode Desktop**, in a stable
directory where you keep plugins. They work in macOS/Linux terminals and
Windows PowerShell:

```sh
git clone https://github.com/Roniakia/opencode-fleet-stats.git
cd opencode-fleet-stats
npm ci
npm run check
```

`npm run check` type-checks, tests, builds and checks publication files. The
build produces **`dist/gui-experimental.cjs`**. Do not copy just the source files
into OpenCode and expect the GUI to compile itself.

Print your installation's absolute file URL:

```sh
node -e "console.log(require('node:url').pathToFileURL(process.cwd()).href)"
```

Add that URL to the **`plugins` array in your global OpenCode configuration**
(`~/.config/opencode/opencode.json` or `opencode.jsonc`, whichever you already
use). Merge it into the existing configuration; do not replace unrelated
settings or add a duplicate entry.

```jsonc
{
  "plugins": [
    "file:///ABSOLUTE/PATH/TO/opencode-fleet-stats"
  ]
}
```

The URL above is a placeholder: use the exact URL printed by Node, including
the drive letter on Windows. Do not put this GUI plugin only in `cli.json`.

OpenCode watches configuration changes and local GUI bundle rebuilds. Check
**Settings → Extensions → Plugins** for its status, then open **View → Usage**.
A full Desktop or background-service restart should not normally be necessary.

No separate provider credentials, server addresses or machine-specific plugin
settings are shipped. Add/manage your own connections in OpenCode's Servers
settings.

This repository documents a **clone-and-build installation**. It does not
assume an npm registry release or an unverified GitHub-package install syntax.

## Install with a prompt

Paste this into an OpenCode conversation running **locally on your Desktop
computer**:

```text
Install the OpenCode Desktop V2 GUI plugin from:
https://github.com/Roniakia/opencode-fleet-stats

Read the repository README and applicable AGENTS.md instructions first.
Use a stable plugin directory of my own, not a temporary directory.
If the plugin is already present, inspect its location, origin and changes;
do not overwrite local edits, reset it or clone a duplicate.

Inspect package.json and the build scripts before running dependency scripts.
Check that Node.js 22.12+ and Git are available. Clone the repository if needed,
then run npm ci and npm run check in its directory. Confirm the GUI export
resolves to dist/gui-experimental.cjs.

Print the absolute installation file URL with Node's pathToFileURL.
Inspect my existing global OpenCode configuration, back it up before editing,
and merge that URL into its plugins array without replacing other entries,
comments, credentials or settings. Reuse an existing entry if it is correct.
Do not configure the plugin only in cli.json.

Verify plugin status or loading errors if available. Local configuration and
GUI changes should hot-reload; do not restart my apps unnecessarily.
Do not modify server connections, upload usage data, reset cached statistics
or publish anything.

Report the installed path, build/test results and registration status.
If visual confirmation is needed, ask me to open View → Usage.
```

## Privacy and stored data

- The shipped default store is empty. The repository and package contain **no
  real usage snapshots, credentials, personal server list or user configuration**.
- Collection uses the host's authenticated OpenCode clients to read configured
  servers. It does not send usage to this project's author or an analytics
  service, and does not call model providers directly.
- Compact message records cache IDs, model keys, token counters and timestamps.
  The cache also contains session titles, server names/URLs, context limits,
  collection timestamps and optional error messages. **Treat your cache and
  diagnostic logs as private.**
- Prompt text, assistant response text and message parts are not collected.
  This does not make cached metadata non-sensitive.
- State is persisted in OpenCode's plugin-scoped global store, not in this
  repository. Publishing or updating the plugin does not erase your local
  statistics.
- Development preview records and test fixtures are synthetic and use
  placeholder addresses. Neither preview nor tests are shipped in the package.

## How to read the numbers

| Metric | Meaning |
|---|---|
| Tokens | Input + output tokens; not a billable-usage or monetary-cost estimate |
| Generation speed | `sum(output) / (sum(generation-window ms) / 1000)`; not an average of averages |
| Model runtime | Sum of `completed − created` durations; parallel requests overlap; not GPU compute time |
| Cache / reasoning | Independent counters whose provider semantics may overlap; never added as disjoint slices |
| Daily activity | Message creation date in the device time zone; missing records do not prove zero usage |
| Context fill | Share of token-bearing requests in each bucket, not average fullness; 128K fallback for missing catalog limits |

History is derived only from server session/message data. Collection walks up
to 500 latest listed non-archived sessions per server; previously cached
sessions remain retained. Unchanged sessions are skipped using their update
timestamp. Failed walks keep the previous successful snapshot atomically.

“All collected history” does not guarantee complete lifetime usage, recover
deleted history that was never collected, or deduplicate histories copied
between servers. There is no live background event meter, pricing database or
energy estimate.

## Update

For an unmodified clone, from its directory:

```sh
git pull --ff-only
npm ci
npm run check
```

Do not discard local changes to make an update succeed. The local GUI loader
should reload the rebuilt bundle. If you synchronize source between devices,
build on the Desktop computer too: dependencies and `dist/` are not tracked.

## Uninstall

Remove this plugin's entry from the global `plugins` array, or disable its GUI
in **Settings → Extensions → Plugins**. Preserve other plugin entries. Cached
statistics are not automatically deleted; removing the clone is not a cache
reset.

## Development

```sh
npm ci
npm run check
npm run dev
```

`npm run dev` rebuilds the local GUI bundle on changes. For an isolated visual
preview:

```sh
npm run preview:dashboard
```

Open `http://127.0.0.1:4179`. This runs the actual SolidJS dashboard with mock
host primitives and synthetic records. Preview controls cover themes, first
collection, collecting, failed collection, long tails, empty history and
offline states. The installed Desktop host remains the final styling authority.

```text
src/gui.tsx                  GUI bundle entry
src/gui/definition.ts         catalogue and empty plugin-scoped store
src/gui/window.tsx            settings, command, titlebar and refresh lifecycle
src/gui/main.ts               native View → Usage menu integration
src/gui/collect.ts            read-only history collection
src/gui/cache.ts              stored schema and aggregation primitives
src/gui/stats.ts              daily series and model comparisons
src/gui/views/                dashboard, scoped styles, copy and formatting
test/                        automated tests using synthetic records
preview/                     development-only component preview
scripts/check-publication.mjs publication-file hygiene checks
```

Use `npm pack --dry-run` to inspect the distributable. Its allowlist includes
only the compiled GUI bundle, package metadata, README, changelog and MIT
license. `prepack` runs the full checks before packaging.

## Troubleshooting

- **Plugin missing:** check the global config's file URL and built GUI export,
  then its status in Settings → Extensions → Plugins.
- **Build fails:** check the Node version, use `npm ci`, and consult errors
  before changing dependencies. The GUI API is experimental.
- **Server fails or is offline:** other server snapshots remain available.
  Reconnect using OpenCode's own server settings, then refresh.
- **Unexpected totals:** review collection limits, archived/deleted history,
  retained snapshots and copied histories before assuming billing equivalence.

Report reproducible problems in
[GitHub Issues](https://github.com/Roniakia/opencode-fleet-stats/issues).
Redact server URLs, session titles/IDs, credentials and error details before
sharing screenshots or logs.

## License

[MIT](LICENSE).
