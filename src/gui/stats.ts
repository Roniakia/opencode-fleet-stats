import { addStat, emptyStat, foldServer, speedOf } from "./cache"
import type { FleetState, ServerTotals, Stat } from "./cache"

export interface DayUsage {
  date: number
  input: number
  output: number
  messages: number
}

export interface ModelUsage {
  key: string
  stat: Stat
  servers: { id: string; stat: Stat }[]
}

/** Calendar boundaries, not fixed 24-hour increments (DST-safe). */
export function dayStart(time: number): number {
  const date = new Date(time)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

/** One fold per snapshot. UI filters never refold message history. */
export function dashboardData(state: FleetState, now: number) {
  const stat = emptyStat()
  const servers: Record<string, ServerTotals> = {}
  const models = new Map<string, ModelUsage>()
  const dates: DayUsage[] = Array.from({ length: 14 }, (_, i) => {
    const date = new Date(dayStart(now))
    date.setDate(date.getDate() - 13 + i)
    return { date: date.getTime(), input: 0, output: 0, messages: 0 }
  })
  const days = new Map(dates.map((day) => [day.date, day]))
  let sessions = 0
  let messages = 0
  for (const [id, entry] of Object.entries(state.servers)) {
    const totals = foldServer(entry)
    servers[id] = totals
    addStat(stat, totals.stat)
    sessions += totals.sessions
    messages += totals.messages
    for (const [key, stat] of Object.entries(totals.models)) {
      let model = models.get(key)
      if (!model) {
        model = { key, stat: emptyStat(), servers: [] }
        models.set(key, model)
      }
      addStat(model.stat, stat)
      model.servers.push({ id, stat })
    }
    for (const session of Object.values(entry.sessions)) {
      for (const msg of session.msgs) {
        if (!Number.isFinite(msg.c)) continue
        const day = days.get(dayStart(msg.c))
        if (!day) continue
        day.input += msg.i
        day.output += msg.o
        day.messages++
      }
    }
  }
  return { stat, servers, models: [...models.values()], days: dates, sessions, messages }
}

export type ModelSort = "tokens" | "speed" | "runtime"
export function tokenTotal(stat: Stat): number {
  return stat.input + stat.output
}

export function filterModels(models: ModelUsage[], server: string, query: string, sort: ModelSort): ModelUsage[] {
  const result = models.flatMap((model) => {
    const records = server === "" ? model.servers : model.servers.filter((s) => s.id === server)
    if (!records.length || !model.key.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) return []
    const stat = emptyStat()
    for (const record of records) addStat(stat, record.stat)
    return [{ key: model.key, stat, servers: records }]
  })
  const value = (model: ModelUsage) =>
    sort === "speed" ? speedOf(model.stat) ?? -1 : sort === "runtime" ? model.stat.runtimeMs : tokenTotal(model.stat)
  return result.sort((a, b) => value(b) - value(a) || a.key.localeCompare(b.key))
}
