import { useState } from "react"
import { ActivityTimeline, AdaptiveHeight, Button } from "@limo-ui/react"
import { History, TriangleAlert, FastForward } from "lucide-react"
import { date, range, type Display } from "./copy"
import {
  active,
  apply,
  block,
  clock,
  dayIn,
  host,
  type Desk,
  type Booking,
  type Duration,
  type Zone,
} from "./model"
import { ZoneField } from "./Picker"
export function When({ at, minutes, t, zone, locale }: Display & { at: number; minutes: Duration }) {
  const choices: Zone[] = zone === host ? [host] : [zone, host]
  return (
    <div className="mr-when">
      {choices.map((z) => (
        <div key={z}>
          <span>{t.cities[z]}</span>
          <strong>{range(at, minutes, z, locale)}</strong>
        </div>
      ))}
    </div>
  )
}
type Props = Display & {
  db: Desk
  row: Booking
  select: (id: number) => void
  move: () => void
  change: (zone: Zone) => void
  commit: (action: Parameters<typeof apply>[1]) => void
}
export function Agenda(props: Props) {
  const { db, row, t, locale, zone, select, move, commit } = props
  const [conflict, warn] = useState(false)
  const held = db.rows.some((r) => r.status === "held")
  const reason = block(db, row.at, row.minutes, row.id)
  const log = row.events.map((event, index) => ({
    id: String(index),
    title: t[event.kind],
    timeLabel: date(dayIn(event.time, zone), locale) + " · " + clock(event.time, zone),
    dateTime: new Date(event.time).toISOString(),
    details:
      (event.from ? range(event.from, row.minutes, zone, locale) + " → " : "") +
      range(event.at, row.minutes, zone, locale),
  }))
  return (
    <div className="mr-agenda">
      <section className="mr-index">
        <h2>
          {t.bookings} · {db.rows.length}
        </h2>
        <ZoneField {...props} />
        <AdaptiveHeight>
          {held && (
            <div className="mr-tick">
              <p>{t.tickNote}</p>
              <Button variant="secondary" onClick={() => commit({ kind: "tick" })}>
                <FastForward size={15} />
                {t.tick}
              </Button>
            </div>
          )}
        </AdaptiveHeight>
        <div className="mr-entries">
          {db.rows.map((r) => (
            <button
              key={r.id}
              aria-pressed={row.id === r.id}
              onClick={() => {
                select(r.id)
                warn(false)
              }}
            >
              <strong>{r.guest}</strong>
              <span data-state={r.status}>{t[r.status]}</span>
              <small>
                {range(r.at, r.minutes, zone, locale)} · #{r.id}
              </small>
            </button>
          ))}
        </div>
      </section>
      <section className="mr-record">
        <div className="mr-line">
          <h2>
            {row.guest} · #{row.id}
          </h2>
          <span role="status" data-state={row.status}>
            {t[row.status]}
          </span>
        </div>
        <p>
          {t.topic} · {row.minutes}
          {t.min}
        </p>
        <When {...props} {...row} />
        <div className="mr-actions">
          {row.status === "held" ? (
            <Button onClick={() => commit({ kind: "confirm", id: row.id })}>{t.confirmBtn}</Button>
          ) : (
            <Button onClick={move}>{active(row) ? t.moveBtn : t.alternate}</Button>
          )}
          {active(row) ? (
            <Button variant="secondary" onClick={() => commit({ kind: "cancel", id: row.id })}>
              {t.cancelBtn}
            </Button>
          ) : (
            <Button
              variant="secondary"
              onClick={() => (reason ? warn(true) : commit({ kind: "restore", id: row.id }))}
            >
              {t.restoreBtn}
            </Button>
          )}
        </div>
        <AdaptiveHeight>
          {conflict && reason && (
            <div className="mr-alert" role="alert">
              <TriangleAlert size={18} />
              <div>
                <strong>{t[reason]}</strong>
                <p>{t.lost}</p>
              </div>
            </div>
          )}
        </AdaptiveHeight>
        <h3>
          <History size={17} />
          {t.history} · {t.cities[zone]}
        </h3>
        <AdaptiveHeight>
          <ActivityTimeline items={log} label={t.history} />
        </AdaptiveHeight>
      </section>
    </div>
  )
}
