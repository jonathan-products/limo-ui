import type { CalendarEvent } from "./planning-schedule.js"
import type { LimoLocale } from "../locale.js"

const DAY = 86400000
const MINUTE = 60000

// Calendar values represent a local civil date. Event endpoints are absolute instants.
export function civilDay(date: Date) {
  const day = new Date(0)
  day.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate())
  return day.getTime()
}

export function calendarDay(day: number) {
  const civil = new Date(day)
  const value = new Date(0)
  value.setHours(12, 0, 0, 0)
  value.setFullYear(civil.getUTCFullYear(), civil.getUTCMonth(), civil.getUTCDate())
  return value
}

function dayInZone(at: number, format: Intl.DateTimeFormat) {
  const parts = format.formatToParts(at)
  const get = (key: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === key)?.value)
  return Date.UTC(get("year"), get("month") - 1, get("day"))
}

// Find the first real instant on (or after) this date. Named zones can skip midnight,
// repeat a clock hour, or skip an entire civil date. Never add 24 hours to local midnight.
function boundary(day: number, format: Intl.DateTimeFormat) {
  let low = day - DAY
  let high = day + DAY
  while (high - low > 1) {
    const mid = Math.floor((high + low) / 2)
    if (dayInZone(mid, format) < day) low = mid
    else high = mid
  }
  return high
}

export function dayFormat(timeZone: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" })
}

export function todayInZone(timeZone: string) {
  return calendarDay(dayInZone(Date.now(), dayFormat(timeZone)))
}

function duration(ms: number, locale: LimoLocale) {
  const hours = Math.floor(ms / 3600000)
  const minutes = Math.floor(ms / MINUTE) % 60
  const seconds = Math.floor(ms / 1000) % 60
  const units = locale === "en" ? [" hr", " min", " sec"] : [" 小时", " 分钟", " 秒"]
  const text = [hours, minutes, seconds]
    .map((n, i) => (n ? n + units[i] : ""))
    .filter(Boolean)
    .join(" ")
  return text || (locale === "en" ? "<1 sec" : "不足 1 秒")
}

function describe(event: CalendarEvent, locale: LimoLocale, zone: string, format: Intl.DateTimeFormat) {
  const start = event.date.getTime()
  const end = event.endDate!.getTime()
  const differentDay = dayInZone(start, format) !== dayInZone(end, format)
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" })
  const at = (ms: number) => offset.formatToParts(ms).find((part) => part.type === "timeZoneName")?.value
  const clock = new Intl.DateTimeFormat(locale, {
    timeZone: zone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    ...(differentDay && { month: "short", day: "numeric" }),
    ...(at(start) !== at(end) && { timeZoneName: "shortOffset" }),
  })
  return {
    start,
    end,
    event,
    label: clock.format(start) + "–" + clock.format(end),
    duration: duration(end - start, locale),
  }
}

type Interval = ReturnType<typeof describe>

function place(events: Interval[], from: number, to: number) {
  const occupied: number[] = []
  return events
    .filter((item) => item.start < to && item.end > from && from < to)
    .map((item) => {
      const start = (Math.max(item.start, from) - from) / MINUTE
      const end = (Math.min(item.end, to) - from) / MINUTE
      // Reserve a half-hour for a 44 px target. At midnight expand it to the
      // start side without ever changing the interval shown inside.
      const hitStart = Math.min(start, (to - from) / MINUTE - 30)
      const hitEnd = Math.max(end, hitStart + 30)
      const available = occupied.findIndex((through) => through <= hitStart)
      const lane = available === -1 ? occupied.length : available
      occupied[lane] = hitEnd
      return { ...item, startMinute: start, endMinute: end, hitStart, hitEnd, lane }
    })
}

export type ScheduleDay = ReturnType<typeof buildSchedule>["days"][number]

export function buildSchedule(
  events: readonly CalendarEvent[],
  date: Date,
  view: "day" | "week",
  weekStartsOn: number,
  zone: string,
  locale: LimoLocale,
) {
  const format = dayFormat(zone)
  const anchor = civilDay(date)
  const first = view === "day" ? anchor : anchor - ((date.getDay() - weekStartsOn + 7) % 7) * DAY
  const count = view === "day" ? 1 : 7
  const bounds = Array.from({ length: count + 1 }, (_, index) => boundary(first + index * DAY, format))
  const intervals = events
    .filter(
      (event) =>
        event.endDate &&
        event.date < event.endDate &&
        +event.date < bounds[count] &&
        +event.endDate > bounds[0],
    )
    .map((event) => describe(event, locale, zone, format))
    .sort((a, b) => a.start - b.start || b.end - a.end)
  const days = Array.from({ length: count }, (_, i) => {
    const day = first + i * DAY
    const shifts = place(intervals, bounds[i], bounds[i + 1])
    const allDay = events.filter((event) => !event.endDate && civilDay(event.date) === day)
    return {
      date: calendarDay(day),
      start: bounds[i],
      end: bounds[i + 1],
      shifts,
      allDay,
      selected: day === anchor,
    }
  })
  const blocks = days.flatMap((day) => day.shifts)
  const length = Math.max(3, ...days.map((day) => Math.ceil((day.end - day.start) / 3600000)))
  const hour = blocks.reduce(
    (min, item) => Math.min(min, Math.floor(item.hitStart / 60)),
    blocks.length ? length - 3 : 9,
  )
  const until = blocks.reduce((max, item) => Math.max(max, Math.ceil(item.hitEnd / 60)), hour + 3)
  return { days, hour, until }
}

export function moveDate(date: Date, amount: number) {
  return calendarDay(civilDay(date) + amount * DAY)
}
