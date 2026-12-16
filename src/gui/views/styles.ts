/** Only plugin-owned selectors. The host owns sections, rows, fonts and surfaces. */
export const dashboardStyles = `
.fleet-dashboard {
  --fleet-text: var(--text-base, currentColor);
  --fleet-muted: var(--text-weak, currentColor);
  --fleet-line: var(--border-base, color-mix(in srgb, currentColor 16%, transparent));
  --fleet-soft: var(--surface-raised-base, color-mix(in srgb, currentColor 4%, transparent));
  --fleet-bg: var(--surface-base, transparent);
  --fleet-accent: var(--text-success-base, var(--text-interactive-base, var(--text-base, currentColor)));
  --fleet-output: var(--text-info-base, var(--text-base, currentColor));
  --fleet-warning: var(--text-warning-base, var(--text-base, currentColor));
  color: var(--fleet-text); container-type: inline-size;
}
.fleet-dashboard * { box-sizing: border-box }
.fleet-dashboard button, .fleet-dashboard input, .fleet-dashboard select { font: inherit; color: inherit }
.fleet-dashboard :focus-visible { outline: 2px solid currentColor; outline-offset: 3px }
.fleet-dashboard svg { display: block }
.fleet-dashboard .fleet-muted { color: var(--fleet-muted) }
.fleet-dashboard .fleet-caption { font-size: 11px; color: var(--fleet-muted); line-height: 1.6 }
.fleet-dashboard .fleet-scope { padding: 12px 20px 0; font-size: 10px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-scope + .fleet-metrics { padding-top: 10px }
.fleet-dashboard .fleet-metrics { display: grid; grid-template-columns: 1.25fr 1fr 1fr; padding: 22px 0 }
.fleet-dashboard .fleet-metric { padding: 0 20px; border-inline-start: 1px solid var(--fleet-line); min-width: 0 }
.fleet-dashboard .fleet-metric:first-child { border: 0 }
.fleet-dashboard .fleet-metric-label { font-size: 12px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-metric-value { display: block; font-size: 29px; font-weight: 550; line-height: 1.35; letter-spacing: -.8px; margin: 6px 0 4px; font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-metric-note { font-size: 11px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-speed-unit { font-size: 12px; font-weight: 400; letter-spacing: 0; color: var(--fleet-muted) }
.fleet-dashboard .fleet-speed-table .fleet-speed-unit { display: block; font-size: 10px; margin-top: 3px }
.fleet-dashboard .fleet-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 16px; font-size: 11px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-status { display: flex; align-items: center; gap: 7px; flex-wrap: wrap }
.fleet-dashboard .fleet-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--fleet-accent); display: inline-block; flex: none }
.fleet-dashboard .fleet-dot-offline { background: transparent; border: 1px solid currentColor }
.fleet-dashboard .fleet-notice { padding: 11px 20px; font-size: 11px; color: var(--fleet-muted); border-top: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-analytics { display: grid; grid-template-columns: minmax(0, 1.8fr) minmax(220px, 1fr) }
.fleet-dashboard .fleet-trend { padding: 20px; min-width: 0 }
.fleet-dashboard .fleet-chart-heading { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; margin-bottom: 20px }
.fleet-dashboard h3 { font-size: 12px; font-weight: 550; margin: 0 0 3px }
.fleet-dashboard p { margin: 0 }
.fleet-dashboard .fleet-legend { display: flex; gap: 12px; flex-wrap: wrap; font-size: 10px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-swatch { display: inline-block; width: 7px; height: 7px; border-radius: 2px; margin-inline-end: 5px; background: var(--fleet-accent) }
.fleet-dashboard .fleet-swatch-output { background: var(--fleet-output); border-radius: 0 }
.fleet-dashboard .fleet-chart { display: grid; grid-template-columns: 35px minmax(0, 1fr); gap: 8px }
.fleet-dashboard .fleet-y-axis { display: flex; flex-direction: column; justify-content: space-between; font-size: 9px; color: var(--fleet-muted); text-align: end }
.fleet-dashboard .fleet-chart svg { width: 100%; height: 155px; overflow: visible }
.fleet-dashboard .fleet-day { cursor: pointer; outline: none }
.fleet-dashboard .fleet-day-highlight { fill: transparent }
.fleet-dashboard .fleet-day:hover .fleet-day-highlight, .fleet-dashboard .fleet-day[aria-pressed=true] .fleet-day-highlight { fill: var(--fleet-soft) }
.fleet-dashboard .fleet-day:focus-visible .fleet-day-highlight { stroke: currentColor; stroke-width: 2 }
.fleet-dashboard .fleet-axis { display: flex; justify-content: space-between; font-size: 10px; color: var(--fleet-muted); margin: 8px 0 0 43px }
.fleet-dashboard .fleet-inspector { display: flex; align-items: center; flex-wrap: wrap; justify-content: space-between; gap: 6px 10px; border: 1px solid var(--fleet-line); background: var(--fleet-bg); border-radius: 6px; padding: 10px; margin: 17px 0 10px; font-size: 10px; font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-accounting { padding: 20px; border-inline-start: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-counter-group { margin-top: 15px }
.fleet-dashboard .fleet-counter-group + .fleet-counter-group { border-top: 1px solid var(--fleet-line); padding-top: 14px }
.fleet-dashboard .fleet-counter { margin-bottom: 13px }
.fleet-dashboard .fleet-counter-label { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; margin-bottom: 6px }
.fleet-dashboard .fleet-counter-label span { color: var(--fleet-muted) }
.fleet-dashboard .fleet-counter-label strong { font-weight: 500; font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-bar { display: block; width: 100%; height: 4px; color: var(--fleet-accent) }
.fleet-dashboard .fleet-bar-track { fill: var(--fleet-soft) }
.fleet-dashboard .fleet-chart-note { padding: 11px 20px; font-size: 10px; color: var(--fleet-muted); border-top: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-toolbar { display: flex; flex-wrap: wrap; gap: 10px 16px; align-items: center; justify-content: space-between; padding: 12px 20px; border-bottom: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-filters { display: flex; flex-wrap: wrap; align-items: center; gap: 8px }
.fleet-dashboard .fleet-filter-select { max-width: 190px }
.fleet-dashboard .fleet-filter-input { width: 155px; min-width: 0 }
.fleet-dashboard .fleet-servers-heading { font-size: 13px; font-weight: 550; margin: 0 }
.fleet-dashboard .fleet-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-table th { font-size: 10px; color: var(--fleet-muted); font-weight: 500; text-align: end; padding: 10px 16px; border-bottom: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-table th:first-child { width: 40%; text-align: start }
.fleet-dashboard .fleet-table td { padding: 13px 16px; text-align: end; border-bottom: 1px solid var(--fleet-line); font-size: 12px; vertical-align: middle; overflow-wrap: anywhere }
.fleet-dashboard .fleet-table td:first-child { text-align: start }
.fleet-dashboard .fleet-table tbody tr:last-child td { border-bottom: 0 }
.fleet-dashboard .fleet-model-button { display: flex; align-items: center; gap: 8px; color: inherit; border: 0; padding: 0; background: transparent; cursor: pointer; text-align: start; width: 100%; font: inherit }
.fleet-dashboard .fleet-model-button svg { flex: none; color: var(--fleet-muted) }
.fleet-dashboard .fleet-model-button[aria-expanded=true] svg { transform: rotate(90deg); color: inherit }
.fleet-dashboard .fleet-model-button:focus-visible { outline: 2px solid var(--fleet-accent); outline-offset: 3px }
.fleet-dashboard .fleet-model-button[aria-expanded=true], .fleet-dashboard .fleet-model-button:hover { color: var(--fleet-accent) }
.fleet-dashboard .fleet-model-name { display: block; font-weight: 500; overflow-wrap: anywhere }
.fleet-dashboard .fleet-model-sub { display: block; font-size: 10px; margin-top: 3px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-model-bar { margin-top: 7px }
.fleet-dashboard .fleet-table-speed { white-space: nowrap }
.fleet-dashboard .fleet-button-row { display: flex; justify-content: center; padding: 7px 20px; border-top: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-empty-results { text-align: center !important; color: var(--fleet-muted); padding: 25px 20px !important }
.fleet-dashboard .fleet-table td.fleet-drill { padding-block: 4px 14px; background: var(--fleet-soft) }
.fleet-dashboard .fleet-definition { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; margin: 16px 0 }
.fleet-dashboard .fleet-definition div { min-width: 0 }
.fleet-dashboard .fleet-definition dt { font-size: 11px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-definition dd { margin: 3px 0 0; font-size: 14px; font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-server-name { display: flex; align-items: center; gap: 8px; flex-wrap: wrap }
.fleet-dashboard .fleet-badge { border: 1px solid var(--fleet-line); background: var(--fleet-soft); color: var(--fleet-muted); font-size: 9px; padding: 1px 5px; border-radius: 4px }
.fleet-dashboard .fleet-server-url { font-size: 10px; color: var(--fleet-muted); overflow-wrap: anywhere }
.fleet-dashboard .fleet-server-status { text-align: end; font-size: 11px }
.fleet-dashboard .fleet-server-status .fleet-status { justify-content: flex-end }
.fleet-dashboard .fleet-server-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 15px; padding: 15px 20px; border-top: 1px solid var(--fleet-line); border-bottom: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-server-stats span { display: block; font-size: 10px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-server-stats strong { display: block; font-size: 15px; font-weight: 500; margin-top: 3px; font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-context { padding: 15px 20px }
.fleet-dashboard .fleet-context-heading { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; margin-bottom: 10px }
.fleet-dashboard .fleet-context-meter { height: 9px; width: 100%; color: var(--fleet-accent) }
.fleet-dashboard .fleet-buckets { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 9px 0 }
.fleet-dashboard .fleet-buckets span { display: block; font-size: 10px; color: var(--fleet-muted) }
.fleet-dashboard .fleet-buckets strong { display: block; font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-alert { padding: 13px 20px; background: color-mix(in srgb, var(--fleet-warning) 7%, transparent); border-top: 1px solid var(--fleet-line); font-size: 11px }
.fleet-dashboard .fleet-alert p + p { color: var(--fleet-muted); margin-top: 4px }
.fleet-dashboard .fleet-error { font-size: 10px; color: var(--fleet-muted); margin-top: 7px }
.fleet-dashboard .fleet-error pre { white-space: pre-wrap; overflow-wrap: anywhere; max-height: 140px; overflow: auto }
.fleet-dashboard .fleet-disclosure { border-top: 1px solid var(--fleet-line) }
.fleet-dashboard .fleet-disclosure > summary { cursor: pointer; padding: 12px 20px; font-size: 11px }
.fleet-dashboard .fleet-mini-list { padding: 0 20px 12px }
.fleet-dashboard .fleet-mini-row { display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 5px 16px; padding: 10px 0; border-top: 1px solid var(--fleet-line); font-size: 11px }
.fleet-dashboard .fleet-mini-row:first-child { border: 0 }
.fleet-dashboard .fleet-mini-row > span { overflow-wrap: anywhere; min-width: 0 }
.fleet-dashboard .fleet-mini-row > span:last-child { color: var(--fleet-muted); font-variant-numeric: tabular-nums }
.fleet-dashboard .fleet-mini-list summary { cursor: pointer }
.fleet-dashboard .fleet-mini-list summary::before { content: "›"; color: var(--fleet-muted) }
.fleet-dashboard .fleet-mini-list details[open] > summary::before { transform: rotate(90deg) }
.fleet-dashboard .fleet-mini-list summary > span:first-child { flex: 1 }
.fleet-dashboard .fleet-empty { padding: 42px 24px; text-align: center }
.fleet-dashboard .fleet-empty h3 { font-size: 18px; margin-bottom: 9px }
.fleet-dashboard .fleet-empty p { max-width: 390px; margin: 0 auto 20px; color: var(--fleet-muted); font-size: 12px }
.fleet-dashboard .fleet-footnote { text-align: center; font-size: 10px; color: var(--fleet-muted); padding: 0 20px 20px }
@container (max-width: 700px) {
  .fleet-dashboard .fleet-analytics { grid-template-columns: 1fr }
  .fleet-dashboard .fleet-accounting { border-inline-start: 0; border-top: 1px solid var(--fleet-line) }
  .fleet-dashboard .fleet-counter-group { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 18px }
  .fleet-dashboard .fleet-counter-group + .fleet-counter-group { grid-template-columns: repeat(3, minmax(0, 1fr)) }
  .fleet-dashboard .fleet-table th, .fleet-dashboard .fleet-table td { padding-inline: 12px }
}
@container (max-width: 480px) {
  .fleet-dashboard .fleet-metrics { grid-template-columns: 1fr 1fr; padding: 0 }
  .fleet-dashboard .fleet-metric { padding: 16px 20px }
  .fleet-dashboard .fleet-metric:first-child { grid-column: 1 / -1; border-bottom: 1px solid var(--fleet-line) }
  .fleet-dashboard .fleet-metric:nth-child(2) { border-inline-start: 0 }
  .fleet-dashboard .fleet-metric-value { font-size: 25px }
  .fleet-dashboard .fleet-table-models th:nth-child(4), .fleet-dashboard .fleet-table-models td:nth-child(4) { display: none }
  .fleet-dashboard .fleet-table th, .fleet-dashboard .fleet-table td { padding-inline: 10px }
  .fleet-dashboard .fleet-definition { grid-template-columns: repeat(2, minmax(0, 1fr)) }
  .fleet-dashboard .fleet-counter-group + .fleet-counter-group { grid-template-columns: 1fr }
  .fleet-dashboard .fleet-server-stats strong { font-size: 13px }
  .fleet-dashboard .fleet-context-heading { flex-wrap: wrap; gap: 3px }
  .fleet-dashboard .fleet-filters { width: 100% }
  .fleet-dashboard .fleet-filter-input { flex: 1; width: 110px }
}
@container (max-width: 340px) {
  .fleet-dashboard .fleet-counter-group + .fleet-counter-group { grid-template-columns: 1fr }
  .fleet-dashboard .fleet-legend { gap: 6px }
  .fleet-dashboard .fleet-filter-select { max-width: 150px }
}
`
