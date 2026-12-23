// The host's March 8–26 season ends before the London clock change.
export const host = "Europe/London"
export const zones = [
  "America/New_York",
  host,
  "Asia/Shanghai",
  "Asia/Tokyo",
  "America/Los_Angeles",
] as const
export type Zone = (typeof zones)[number]
export const guests = ["Mira Sun", "Ivo Ray", "Ana Vale", "Sam Reed"]
export type Duration = 30 | 60
const minute = 60_000
export const stamp = (day: number, hour: number, min = 0) => Date.UTC(2027, 2, day, hour, min)
export const calendarDate = (day: number) => new Date(2027, 2, day, 12)
const formats = Object.fromEntries(
  zones.map((timeZone) => [
    timeZone,
    {
      clock: new Intl.DateTimeFormat("en-GB", {
        timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
      day: new Intl.DateTimeFormat("en-GB", { timeZone, day: "numeric" }),
    },
  ]),
)
export const dayIn = (at: number, zone: string) => Number(formats[zone].day.format(at))
export const clock = (at: number, zone: string) => formats[zone].clock.format(at)
export const end = (at: number, minutes: Duration) => at + minutes * minute
const starts = Array.from({ length: 19 }, (_, i) => i + 8)
  .filter((day) => ![0, 6].includes(new Date(stamp(day, 12)).getUTCDay()))
  .flatMap((day) =>
    [10, 10.5, 11, 11.5, 14, 14.5, 15, 15.5, 16, 16.5, 17, 17.5].map((hour) => stamp(day, 0, hour * 60)),
  )
function fits(at: number, minutes: Duration) {
  return starts.includes(at) && (minutes === 30 || (minutes === 60 && starts.includes(end(at, 30))))
}
// Calendar labels and the empty-state search share this immutable season index.
const localStarts = Object.fromEntries(
  zones.map((zone) => [zone, starts.map((at) => ({ at, day: dayIn(at, zone) }))]),
)
export function slots(day: number, zone: Zone, minutes: Duration) {
  return localStarts[zone]
    .filter((slot) => slot.day === day && fits(slot.at, minutes))
    .map((slot) => slot.at)
}
type Status = "held" | "confirmed" | "expired" | "canceled"
type Event = {
  kind: "hold" | "move" | "cancel" | "confirm" | "restore" | "expire"
  time: number
  at: number
  from?: number
}
export type Booking = {
  id: number
  guest: string
  at: number
  minutes: Duration
  status: Status
  events: Event[]
}
export type Desk = { now: number; rows: Booking[] }
export const active = (row: Booking) => row.status === "held" || row.status === "confirmed"
export function initial(): Desk {
  const at = stamp(10, 11)
  return {
    now: stamp(5, 12),
    rows: [
      {
        id: 1,
        guest: "Ana Vale",
        at,
        minutes: 30,
        status: "confirmed",
        events: [{ kind: "confirm", time: stamp(5, 10), at }],
      },
      {
        id: 2,
        guest: "Ivo Ray",
        at,
        minutes: 30,
        status: "canceled",
        events: [
          { kind: "cancel", time: stamp(5, 9), at },
          { kind: "confirm", time: stamp(4, 15), at },
        ],
      },
    ],
  }
}
export function block(db: Desk, at: number, minutes: Duration, ignore?: number) {
  return conflict(db, at, minutes, ignore)?.reason
}
export function conflict(
  db: Desk,
  at: number,
  minutes: Duration,
  ignore?: number,
): { reason: "studio" | "buffer" | "held" | "busy"; booking?: Booking } | undefined {
  const until = end(at, minutes)
  const buffer = 15 * minute
  const day = dayIn(at, host)
  const studio = stamp(day, 15)
  if (at < studio + 30 * minute && until > studio) return { reason: "studio" }
  if (at < studio && until + buffer > studio) return { reason: "buffer" }
  const rows = db.rows.filter((row) => row.id !== ignore && active(row))
  const hit = rows.find((row) => at < end(row.at, row.minutes) && row.at < until)
  if (hit) return { reason: hit.status === "held" ? "held" : "busy", booking: hit }
  const near = rows.find((row) => at < end(row.at, row.minutes) + buffer && row.at < until + buffer)
  if (near) return { reason: "buffer", booking: near }
}
type Action =
  | { kind: "tick" }
  | { kind: "hold"; guest: string; minutes: Duration; at: number }
  | { kind: "move"; id: number; at: number }
  | { kind: "confirm" | "restore" | "cancel"; id: number }
function record(row: Booking, status: Status, event: Event): Booking {
  return { ...row, status, at: event.at, events: [event, ...row.events] }
}
function change(db: Desk, row: Booking, action: Exclude<Action, { kind: "hold" | "tick" }>): Booking {
  const { kind } = action
  const event = { kind, time: db.now, at: row.at }
  if (kind === "cancel" && active(row)) return record(row, "canceled", event)
  if (kind === "confirm" && row.status === "held") return record(row, "confirmed", event)
  if (kind === "restore" && !active(row) && !block(db, row.at, row.minutes))
    return record(row, "confirmed", event)
  if (
    kind === "move" &&
    row.status !== "held" &&
    action.at !== row.at &&
    fits(action.at, row.minutes) &&
    !block(db, action.at, row.minutes, row.id)
  )
    return record(row, "confirmed", { ...event, at: action.at, from: row.at })
  return row
}
export function apply(db: Desk, action: Action): Desk {
  if (action.kind === "hold") {
    const { guest, at, minutes } = action
    if (!guests.includes(guest) || !fits(at, minutes) || block(db, at, minutes)) return db
    const row: Booking = {
      id: db.rows.length + 1,
      guest,
      at,
      minutes,
      status: "held",
      events: [{ kind: "hold", time: db.now, at }],
    }
    return { ...db, rows: [row, ...db.rows] }
  }
  if (action.kind === "tick") {
    if (!db.rows.some((row) => row.status === "held")) return db
    const now = db.now + 5 * minute
    return {
      now,
      rows: db.rows.map((row) =>
        row.status === "held" ? record(row, "expired", { kind: "expire", time: now, at: row.at }) : row,
      ),
    }
  }
  const row = db.rows.find((row) => action.id === row.id)
  if (!row) return db
  const next = change(db, row, action)
  return next === row ? db : { ...db, rows: db.rows.map((r) => (r === row ? next : r)) }
}
