![Fleet Stats for OpenCode Desktop — Know your usage. Plan your work.](docs/readme/hero.png)

<p align="center">
  <a href="#install"><strong>Install</strong></a> &nbsp; · &nbsp;
  <a href="#usage-patterns">Usage patterns</a> &nbsp; · &nbsp;
  <a href="#compare-models">Compare models</a> &nbsp; · &nbsp;
  <a href="#privacy">Privacy</a> &nbsp; · &nbsp;
  <a href="LICENSE">MIT</a>
</p>

**Fleet Stats** is a read-only dashboard for **OpenCode Desktop V2**. It brings together your local and remote history so you can see where your tokens and time went, then use that experience to plan your next task.

## Usage patterns

**What made Tuesday so busy?** Select a day in the 14-day chart to see how much input you sent and how much output your models generated.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/overview-dark.png">
  <img alt="Fleet overview with a 14-day input and output chart, token counters and a saved offline snapshot" src="docs/readme/overview-light.png">
</picture>

**[Full light theme](docs/screenshots/light.png)** &nbsp; · &nbsp; **[Full dark theme](docs/screenshots/dark.png)** &nbsp; · &nbsp; [How we simulate the data](docs/screenshots/README.md)

- **Plan a similar task.** If a large code review drove up input tokens, try sending a smaller set of files next time.
- **Decide when to start fresh.** See how often requests used at least 75% of the context window. If that’s common, consider splitting longer work into focused sessions.
- **Read totals in context.** Offline servers still contribute their last successful snapshot. Check the collection time before comparing days.

## Compare models

**Where would you run your next batch of requests?** In this simulated history, the same model generated **43.2 tokens/s locally** and **38.4 on Remote A**. Select the model to see the difference behind the combined **40.3 tokens/s**.

![Silent demo: search for Opus, open its per-server breakdown, then rank all models by generation speed.](docs/readme/tour.webp)

<sub>Real dashboard, simulated history. Filter by server to narrow the comparison, or sort by tokens, speed or runtime.</sub>

## Install

You’ll need **OpenCode Desktop V2**, **Git** and **Node.js 22.12+** (24 LTS recommended) on the Desktop machine. Install from source using either method below.

> This Desktop-only plugin uses the experimental GUI API in `@opencode/plugin` 2.5.1. Newer Desktop releases may require updates.

<details>
<summary><strong>Install with an OpenCode prompt</strong></summary>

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

</details>

<details>
<summary><strong>Install manually · macOS, Linux or Windows</strong></summary>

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

</details>

Open **View → Usage**, click **Fleet** in the title bar, or run **Open Fleet Stats** from the command palette. Manage connections in Desktop’s **Servers** settings.

## Privacy

Fleet Stats reads history through OpenCode’s authenticated clients. It makes no direct requests to model providers and sends no analytics to the plugin author. **Prompt and response text are not stored in the plugin cache.**

OpenCode’s plugin store retains session titles, IDs, model keys, token counts, timestamps, context limits, server names and URLs, and possible errors. Treat the cache and logs as private. The plugin ships with an empty store.

## Reference

<details>
<summary><strong>Metrics and history limits</strong></summary>

| Metric | Meaning |
|---|---|
| Tokens | Input + output tokens; not a billable-usage or monetary-cost estimate |
| Generation speed | Total output tokens divided by total generation seconds, using only requests with a positive generation window |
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

</details>

<details>
<summary><strong>Update and uninstall</strong></summary>

**Update**

For an unmodified clone, from its directory:

```sh
git pull --ff-only
npm ci
npm run check
```

Do not discard local changes to make an update succeed. The local GUI loader
should reload the rebuilt bundle. If you synchronize source between devices,
build on the Desktop computer too: dependencies and `dist/` are not tracked.

**Uninstall**

Remove this plugin's entry from the global `plugins` array, or disable its GUI
in **Settings → Extensions → Plugins**. Preserve other plugin entries. Cached
statistics are not automatically deleted; removing the clone is not a cache
reset.

</details>

<details>
<summary><strong>Development and synthetic preview</strong></summary>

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

</details>

<details>
<summary><strong>Troubleshooting and reporting issues</strong></summary>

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

</details>

[MIT License](LICENSE) · [Changelog](CHANGELOG.md) · [Report an issue](https://github.com/Roniakia/opencode-fleet-stats/issues)
