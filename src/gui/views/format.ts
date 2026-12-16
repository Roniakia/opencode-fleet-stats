import type { FleetCtx } from "../definition"

/** Read the reactive host locale at each formatting site. */
export function formatters(ctx: FleetCtx) {
  const number = (value: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat(ctx.locale.locale(), options).format(value)
  return {
    number,
    tokens: (value: number) => number(value, { notation: "compact", maximumFractionDigits: value >= 1e9 ? 2 : 1 }),
    percent: (value: number) => number(value, { style: "percent", maximumFractionDigits: 1 }),
    speed: (value: number | undefined) => value === undefined ? ctx.t("unknown") : ctx.t("format.speed", { value: number(value, { maximumFractionDigits: 1, minimumFractionDigits: 1 }) }),
    duration: (ms: number) => {
      const minutes = Math.floor(ms / 60_000)
      return minutes >= 60
        ? ctx.t("format.hours", { hours: number(Math.floor(minutes / 60)), minutes: number(minutes % 60) })
        : minutes > 0
          ? ctx.t("format.minutes", { minutes: number(minutes) })
          : ctx.t("format.seconds", { seconds: number(Math.floor(ms / 1000)) })
    },
    date: (value: number) => new Intl.DateTimeFormat(ctx.locale.locale(), { month: "short", day: "numeric" }).format(value),
    timestamp: (value: number) => new Intl.DateTimeFormat(ctx.locale.locale(), { dateStyle: "medium", timeStyle: "short" }).format(value),
    age: (value: number, now: number) => {
      const seconds = Math.round((value - now) / 1000)
      const [unit, divisor]: [Intl.RelativeTimeFormatUnit, number] = Math.abs(seconds) < 60 ? ["second", 1]
        : Math.abs(seconds) < 3600 ? ["minute", 60] : Math.abs(seconds) < 86400 ? ["hour", 3600] : ["day", 86400]
      return new Intl.RelativeTimeFormat(ctx.locale.locale(), { numeric: "auto" }).format(Math.round(seconds / divisor), unit)
    },
  }
}
