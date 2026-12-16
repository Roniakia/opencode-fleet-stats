# Verification

## Automated checks

```sh
npm ci
npm run check
npm pack --dry-run
```

Checks cover TypeScript, unit tests, the production GUI build and publication
file hygiene. Test fixtures are synthetic.

The tests cover model identity across servers, weighted speed, unknown timing,
independent token accounting, daily creation-date aggregation, calendar/DST
boundaries, missing records, model filters/sorting, long tails, context limits,
locale formatting, immutable folds and atomic retention after failed walks.

## Visual acceptance

Use `npm run preview:dashboard` to exercise the actual SolidJS component with
mock host primitives. Also check the installed Desktop app before a release:

- Light and dark themes; wide, 600px and narrow panes; 200% zoom.
- Model search, server filtering, sorting, expansion and drill-down.
- Chart keyboard focus, Arrow keys, Home/End and selected-day text.
- Focus/selection preserved when an existing snapshot is replaced.
- Empty, collecting, failed collection, offline and no-message states.
- One model, 24+ models, long keys and a query with no results.
- No clipping, horizontal overflow, invalid numbers or missing table columns.
- Clear distinction between saved history, current connectivity and collection
  success; no misleading claim that missing records are zero usage.

The mock host is not a substitute for checking native host components and
user-selected themes in the installed application.

## Publication boundary

Never commit runtime statistics, credentials, local OpenCode configuration,
unredacted logs or personal screenshots. The default global store must stay
empty. Use the package allowlist and inspect the packed file list before
publishing; do not include development fixtures in the distributable.
