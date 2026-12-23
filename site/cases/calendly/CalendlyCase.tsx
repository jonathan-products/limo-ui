import { useRef, useState, useLayoutEffect } from "react"
import { Button, Dialog } from "@limo-ui/react"
import { Sunrise, CalendarDays, NotebookTabs } from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import { Agenda, When } from "./Agenda"
import { Picker } from "./Picker"
import { copy, date, range } from "./copy"
import {
  active,
  apply,
  clock,
  dayIn,
  guests,
  host,
  initial,
  zones,
  type Zone,
  type Duration,
} from "./model"
import "./meridian.css"

export function CalendlyCase({ locale: override }: { locale?: Locale } = {}) {
  const site = useLocale()
  const locale = override ?? site.locale
  const t = copy[locale]
  const [db, write] = useState(initial)
  const [agenda, show] = useState(false)
  const [selected, select] = useState(1)
  const [editing, edit] = useState(false)
  const [day, pick] = useState(10)
  const [zone, setZone] = useState<Zone>(zones[0])
  const [duration, resize] = useState<Duration>(30)
  const [guest, invite] = useState(guests[0])
  const [draft, review] = useState<{ at: number; open: boolean }>()
  const main = useRef<HTMLDivElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const [destination, focus] = useState<"action" | "details" | "banner">()
  const banner = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (!destination) return
    const target =
      destination === "action"
        ? primary.current
        : destination === "details"
          ? heading.current
          : banner.current
    if (destination === "details") opener.current = target
    target?.focus({ preventScroll: true })
    if (destination !== "banner" && window.matchMedia("(max-width:680px)").matches)
      heading.current?.closest(".mr-record")?.scrollIntoView?.({ block: "start" })
    focus(undefined)
  }, [destination])
  const row = db.rows.find((r) => r.id === selected)!
  const moving = editing ? row : undefined
  const minutes = moving?.minutes ?? duration
  function change(next: Zone) {
    if (moving && day === dayIn(moving.at, zone)) pick(dayIn(moving.at, next))
    else if (day === 27 && !next.startsWith("Asia/")) pick(26)
    setZone(next)
  }
  const display = { t, locale, zone, change }
  function navigate(list: boolean) {
    show(list)
    edit(false)
    main.current?.scrollTo?.(0, 0)
  }
  function commit(action: Parameters<typeof apply>[1]) {
    const next = apply(db, action)
    write(next)
    if (action.kind === "hold") select(next.rows[0].id)
    opener.current = main.current
    if (draft?.open) review({ ...draft, open: false })
    if (!agenda) navigate(true)
    focus("details")
  }
  const cancelMove = () => {
    navigate(true)
    if (moving) focus("action")
  }
  function startMove() {
    pick(dayIn(row.at, zone))
    show(false)
    edit(true)
    main.current?.scrollTo?.(0, 0)
    focus("banner")
  }
  return (
    <div ref={main} className="mr-case" tabIndex={-1} lang={locale}>
      <header className="mr-head">
        <strong>
          <Sunrise />
          Meridian
        </strong>
        <nav>
          <Button variant="ghost" aria-pressed={!agenda} onClick={() => agenda && navigate(false)}>
            <CalendarDays size={16} />
            {t.schedule}
          </Button>
          <Button variant="ghost" aria-pressed={agenda} onClick={cancelMove}>
            <NotebookTabs size={16} />
            {t.bookings} · {db.rows.length}
          </Button>
        </nav>
        <small>
          {t.local} · {date(dayIn(db.now, host), locale)} {clock(db.now, host)} UTC
        </small>
      </header>
      <div className="mr-body">
        {moving && (
          <div className="mr-banner">
            <strong>
              {moving.guest} · {t.original} · {range(moving.at, minutes, zone, locale)} {t.cities[zone]}
            </strong>
            <Button ref={banner} variant="secondary" onClick={cancelMove}>
              {active(moving) ? t.keep : t.back}
            </Button>
          </div>
        )}
        {agenda ? (
          <Agenda
            {...display}
            db={db}
            row={row}
            heading={heading}
            primary={primary}
            select={(id) => {
              select(id)
              focus("details")
            }}
            move={startMove}
            commit={commit}
          />
        ) : (
          <Picker
            {...display}
            db={db}
            day={day}
            pick={pick}
            minutes={minutes}
            resize={resize}
            moving={moving}
            review={(at, button) => {
              opener.current = button
              review({ at, open: true })
            }}
          />
        )}
        <footer>
          {t.inspired} · {t.horizon} · {t.noSend}
        </footer>
      </div>
      {draft && (
        <Dialog
          className="mr-dialog"
          open={draft.open}
          finalFocus={opener}
          onOpenChange={(open) => review({ ...draft, open })}
          title={moving ? t.change : t.review}
          description={t.noSend}
        >
          <div className="mr-summary" lang={locale}>
            <strong>
              {t.topic} · {minutes}
              {t.min} · Lou Park
            </strong>
            <p>
              {t.video} · {t.bufferNote}
            </p>
            {moving ? (
              <p>
                {moving.guest} · {t.original} · {range(moving.at, minutes, zone, locale)} {t.cities[zone]}
              </p>
            ) : (
              <label>
                {t.guest}
                <select value={guest} onChange={(e) => invite(e.target.value)}>
                  {guests.map((g) => (
                    <option key={g}>{g}</option>
                  ))}
                </select>
              </label>
            )}
            <When {...display} at={draft.at} minutes={minutes} />
            <Button
              onClick={() =>
                commit(
                  moving
                    ? { kind: "move", id: moving.id, at: draft.at }
                    : { kind: "hold", guest, at: draft.at, minutes },
                )
              }
            >
              {moving ? t.save : t.holdBtn}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
