import { useRef, useState } from "react"
import { AdaptiveHeight, Button, Calendar, Segmented, TimeZonePicker } from "@limo-ui/react"
import { ArrowDown, ArrowRight, CalendarOff, Clock3, Globe2, Video } from "lucide-react"
import { date, type Display } from "./copy"
import {
  block,
  calendarDate,
  clock,
  dayIn,
  host,
  slots,
  zones,
  type Desk,
  type Zone,
  type Booking,
  type Duration,
} from "./model"

type Props = Display & {
  db: Desk
  day: number
  pick: (day: number) => void
  minutes: Duration
  resize: (minutes: Duration) => void
  moving?: Booking
  review: (at: number, button: HTMLElement) => void
}
export function ZoneField({
  zone,
  t,
  change,
}: {
  zone: Zone
  t: Display["t"]
  change: (zone: Zone) => void
}) {
  return (
    <TimeZonePicker
      label={
        <>
          <Globe2 size={15} />
          {t.zone}
        </>
      }
      value={zone}
      zones={zones}
      formatZone={(z) => t.cities[z as Zone]}
      onValueChange={(value) => {
        const match = zones.find((z) => z === value)
        if (match) change(match)
      }}
    />
  )
}
function Host({ t, minutes, resize, moving }: Props) {
  return (
    <aside className="mr-host">
      <div className="mr-sky" aria-hidden="true">
        <svg viewBox="0 0 320 154" preserveAspectRatio="xMidYMid slice">
          <circle cx="215" cy="74" r="34" fill="#ffe7ae" />
          <path d="M0 65Q47 42 126 87T320 68V154H0Z" fill="#958bcc" />
          <path d="M0 106Q76 131 188 88T320 49V154H0Z" fill="#565ba0" />
          <path d="M0 72Q68 59 143 116T320 85V154H0Z" fill="#333a78" />
          <path d="M0 138Q50 123 162 134T320 97V154H0Z" fill="#202850" />
          <path
            stroke="#373461"
            strokeWidth="1.6"
            fill="none"
            d="M110 48q4-2 9 2 2-5 8-6m14-13q4 0 6 3 2-4 6-4m-62 6q4-1 7 1 1-4 7-5"
          />
        </svg>
      </div>
      <div className="mr-bio">
        <div className="mr-person">
          <span aria-hidden="true">LP</span>
          <strong>Lou Park</strong>
          <small>{t.host}</small>
        </div>
        <h1>{t.topic}</h1>
        <p>{t.intro}</p>
        <div className="mr-meta">
          <Video size={16} />
          {t.video}
          <Clock3 size={16} />
          {minutes}
          {t.min}
        </div>
        {!moving && (
          <Segmented
            aria-label={t.duration}
            options={[30, 60].map((n) => ({ label: n + t.min, value: String(n) }))}
            value={String(minutes)}
            onValueChange={(n) => resize(n === "60" ? 60 : 30)}
          />
        )}
        <small>{t.bufferNote}</small>
        <div className="mr-hours">
          <strong>{t.hours}</strong>
          <span>{t.week}</span>
          <div>10:00 – 12:00 · 14:00 – 18:00</div>
        </div>
      </div>
    </aside>
  )
}
export function Picker(props: Props & { change: (zone: Zone) => void }) {
  const { t, day, zone, minutes, db, pick, moving, locale, review } = props
  const [all, toggle] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const month = calendarDate(1)
  const options = (d: number) =>
    slots(d, zone, minutes).map((at) => ({
      at,
      reason: block(db, at, minutes, moving?.id) ?? (at === moving?.at ? ("current" as const) : undefined),
    }))
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: "full" })
  const items = options(day)
  const free = items.filter((i) => !i.reason)
  const hasConflicts = free.length < items.length
  const next =
    !free.length &&
    Array.from({ length: 20 }, (_, i) => 8 + ((day - 7 + i) % 20)).find((d) =>
      options(d).some((i) => !i.reason),
    )
  const jump = () => {
    title.current?.focus()
    title.current?.scrollIntoView?.({ block: "start" })
  }
  return (
    <div className="mr-sheet">
      <Host {...props} />
      <section className="mr-dates">
        <h2>{t.choose}</h2>
        <Calendar
          value={calendarDate(day)}
          today={calendarDate(5)}
          month={month}
          startMonth={month}
          endMonth={month}
          disabled={[
            { before: calendarDate(8) },
            { after: calendarDate(zone.startsWith("Asia/") ? 27 : 26) },
          ]}
          labels={{
            labelDayButton: (d, modifiers) => {
              const closed = !modifiers.disabled && !options(d.getDate()).some((item) => !item.reason)
              return (
                [modifiers.today && t.today, fullDate.format(d), modifiers.selected && t.selected]
                  .filter(Boolean)
                  .join(locale === "zh-CN" ? "，" : ", ") + (closed ? " (" + t.none + ")" : "")
              )
            },
          }}
          weekStartsOn={1}
          onValueChange={(d) => pick(d.getDate())}
        />
        <ZoneField {...props} />
        <Button variant="secondary" className="mr-jump" onClick={jump}>
          {t.jump} · {free.length}
          <ArrowDown size={15} />
        </Button>
      </section>
      <section className="mr-times">
        <h2 tabIndex={-1} ref={title}>
          {date(day, locale, true)}
        </h2>
        <div className="mr-tool">
          <span role="status">
            {free.length} {t.open}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={!hasConflicts}
            aria-pressed={all && hasConflicts}
            onClick={() => toggle(!all)}
          >
            {all && hasConflicts ? t.hide : t.all}
          </Button>
        </div>
        <div className="mr-columns">
          <strong>{t.cities[zone]}</strong>
          {zone !== host && <span>{t.cities[host]}</span>}
        </div>
        <AdaptiveHeight>
          <div className="mr-slots">
            {!free.length && (
              <div className="mr-empty">
                <CalendarOff />
                <strong>{t.none}</strong>
                <p>{minutes === 60 && !moving ? t.closed : t.another}</p>
                {next && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      pick(next)
                      jump()
                    }}
                  >
                    {next > day ? t.next : t.first} · {date(next, locale)}
                  </Button>
                )}
              </div>
            )}
            {(all ? items : free).map(({ at, reason }) => (
              <Button
                key={at}
                variant="secondary"
                disabled={!!reason}
                onClick={(event) => review(at, event.currentTarget)}
              >
                <b>{clock(at, zone)}</b>
                <span className="limo-visually-hidden">
                  {" "}
                  {t.cities[zone]} {date(day, locale)}{" "}
                </span>
                {reason ? (
                  <span>{t[reason]}</span>
                ) : (
                  <>
                    {zone !== host && (
                      <span>
                        {dayIn(at, host) !== day ? t.minus + " " : ""}
                        {clock(at, host)}
                        <span className="limo-visually-hidden">
                          {" "}
                          {t.cities[host]} {date(dayIn(at, host), locale)}
                        </span>
                      </span>
                    )}
                    <ArrowRight size={15} />
                  </>
                )}
              </Button>
            ))}
          </div>
        </AdaptiveHeight>
      </section>
    </div>
  )
}
