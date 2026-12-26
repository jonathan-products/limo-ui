"use client"

import { clsx } from "clsx"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { useState, useMemo, type CSSProperties } from "react"
import { dateMatchModifiers } from "react-day-picker"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Select } from "../controls/choices.js"
import { Segmented } from "../controls/Segmented.js"
import { Heading, Link, Text } from "../foundations/layout.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { Calendar } from "../workflows/Calendar.js"
import type { EventCalendarProps } from "./planning-schedule.js"
import { buildSchedule, civilDay, moveDate, todayInZone, type ScheduleDay } from "./schedule-model.js"

const en = {
  date: "Date",
  day: "Day",
  week: "Week",
  month: "Month",
  agenda: "Agenda",
  empty: "No events",
  allDay: "All day",
  nextDay: "Next day",
  previousDay: "Previous day",
  nextWeek: "Next week",
  previousWeek: "Previous week",
  view: "Calendar view",
  zone: "Time zone",
  schedule: "Schedule",
  offset: "Clock change",
}
const messages = {
  en,
  "zh-CN": {
    date: "日期",
    day: "日",
    week: "周",
    month: "月",
    agenda: "日程",
    empty: "暂无事件",
    allDay: "全天",
    nextDay: "后一天",
    previousDay: "前一天",
    nextWeek: "下一周",
    previousWeek: "上一周",
    view: "日历视图",
    zone: "时区",
    schedule: "日程表",
    offset: "时钟调整",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>
type View = NonNullable<EventCalendarProps["view"]>
const views: View[] = ["day", "week", "month"]
type GridProps = EventCalendarProps & { timeZone: string }
type Chosen = { day: number; id: string }

function disabled(date: Date, props: EventCalendarProps) {
  const month = (d: Date) => d.getFullYear() * 12 + d.getMonth()
  return !!(
    (props.startMonth && month(date) < month(props.startMonth)) ||
    (props.endMonth && month(date) > month(props.endMonth)) ||
    (props.disabled && dateMatchModifiers(date, props.disabled))
  )
}

function adjacentDate(
  date: Date,
  view: View,
  weekStart: number,
  direction: 1 | -1,
  props: EventCalendarProps,
) {
  if (view === "month" || props.disabled === true) return
  const stride = view === "week" ? 7 : 1
  const weekday = view === "week" ? (date.getDay() - weekStart + 7) % 7 : 0
  // Prefer the same weekday, breaking ties in the direction of travel. Exhaust
  // each destination week before skipping it, including at the month bounds.
  const offsets = Array.from({ length: stride }, (_, i) => i - weekday).sort(
    (a, b) => Math.abs(a) - Math.abs(b) || direction * (b - a),
  )
  // A host matcher can disable every date. Bound work to one year in each direction.
  for (let distance = stride; distance <= 366; distance += stride) {
    for (const offset of offsets) {
      const candidate = moveDate(date, direction * distance + offset)
      if (!disabled(candidate, props)) return candidate
    }
  }
}

function ScheduleAgenda({
  day,
  active,
  agendaLabel,
  emptyLabel,
}: {
  day?: ScheduleDay
  active?: string
  agendaLabel?: string
  emptyLabel?: string
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const agenda = agendaLabel ?? copy.agenda
  const rows = day
    ? [...day.allDay.map((event) => ({ event, label: copy.allDay, duration: "" })), ...day.shifts]
    : []
  return (
    <section aria-label={agenda} className="limo-event-agenda">
      <div className="limo-schedule-bar">
        <Heading level={3} size="sm">
          {agenda}
        </Heading>
        {day && (
          <Text size="sm" tone="muted">
            {new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(day.date)}
          </Text>
        )}
      </div>
      <AdaptiveHeight contentClassName="limo-agenda-content">
        {rows.length ? (
          <ul>
            {rows.map(({ event, label, duration }) => (
              <li key={event.id} aria-current={active === event.id || undefined}>
                <div>
                  <Text size="sm" weight="semibold">
                    {event.href ? <Link href={event.href}>{event.title}</Link> : event.title}
                  </Text>
                  {event.details != null && (
                    <Text size="sm" tone="muted">
                      {event.details}
                    </Text>
                  )}
                </div>
                <div>
                  <bdi>{label}</bdi>
                  {duration && (
                    <Text size="sm" tone="muted">
                      {duration}
                    </Text>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Text size="sm" tone="muted">
            {emptyLabel ?? copy.empty}
          </Text>
        )}
      </AdaptiveHeight>
    </section>
  )
}

type RowProps = {
  day: ScheduleDay
  hour: number
  until: number
  timeZone: string
  isSelected: boolean
  disabled: boolean
  active?: string
  onSelect: (date: Date, id?: string) => void
}
function ScheduleRow({ day, hour, until, timeZone, isSelected, disabled, active, onSelect }: RowProps) {
  const { locale } = useLimoLocale()
  const label = new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(day.date)
  const name = new Intl.DateTimeFormat(locale, { weekday: "short" }).format(day.date)
  const lanes = day.shifts.reduce((max, entry) => Math.max(max, entry.lane + 1), 1)
  const percent = (minutes: number) => (minutes / 60 / (until - hour)) * 100 + "%"
  const adjusted = day.end - day.start !== 86400000
  const clock = adjusted
    ? new Intl.DateTimeFormat(locale, { hourCycle: "h23", hour: "2-digit", minute: "2-digit", timeZone })
    : null
  return (
    <div className="limo-schedule-row" data-selected={isSelected || undefined}>
      <button
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-pressed={isSelected}
        onClick={() => onSelect(day.date)}
      >
        <span>{name}</span>
        <strong>{day.date.getDate()}</strong>
        {day.allDay.length > 0 && (
          <small>
            {messages[locale].allDay} · {day.allDay.length}
          </small>
        )}
      </button>
      <div>
        {clock && (
          <div className="limo-schedule-hours" aria-label={messages[locale].offset}>
            {Array.from({ length: until - hour }, (_, index) => (
              <span key={index}>{clock.format(day.start + (hour + index) * 3600000)}</span>
            ))}
          </div>
        )}
        <div className="limo-schedule-tracks" style={{ "--lanes": lanes } as CSSProperties}>
          {day.shifts.map((item) => {
            const { event, label, duration, lane, startMinute, endMinute, hitStart, hitEnd } = item
            const hitLength = hitEnd - hitStart
            const short = startMinute !== hitStart || endMinute !== hitEnd
            const title = [event.title, label, duration].join(" · ")
            return (
              <button
                key={event.id}
                type="button"
                className="limo-shift"
                data-lane={lane}
                data-short={short || undefined}
                disabled={disabled}
                aria-label={title}
                title={title}
                aria-pressed={isSelected && active === event.id}
                onClick={() => onSelect(day.date, event.id)}
                style={
                  {
                    "--lane": lane,
                    "--start": (hitStart / 60 - hour) / (until - hour),
                    inlineSize: percent(hitLength),
                  } as CSSProperties
                }
              >
                <strong>{event.title}</strong>
                <span>
                  {!short && (
                    <>
                      <bdi>{label}</bdi> ·{" "}
                    </>
                  )}
                  {duration}
                </span>
                {short && (
                  <span
                    aria-hidden="true"
                    className="limo-shift-extent"
                    style={{
                      insetInlineStart: ((startMinute - hitStart) / hitLength) * 100 + "%",
                      inlineSize: ((endMinute - startMinute) / hitLength) * 100 + "%",
                    }}
                  />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function ScheduleGrid(props: GridProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const {
    events,
    view: controlledView,
    defaultView,
    onViewChange,
    timeZone,
    timeZoneOptions,
    onTimeZoneChange,
    value,
    defaultValue,
    onValueChange,
    emptyLabel,
    agendaLabel,
    className,
    ...calendar
  } = props
  const [localView, setLocalView] = useState<View>(defaultView ?? "week")
  const [localDay, setLocalDay] = useState(() => defaultValue ?? todayInZone(timeZone))
  const [chosen, setChosen] = useState<Chosen>()
  const view = controlledView ?? localView
  const selection = value === undefined ? localDay : value
  const hasSelection = selection != null && Number.isFinite(+selection)
  const date = hasSelection ? selection : localDay
  const weekStart = calendar.weekStartsOn ?? calendar.locale?.options?.weekStartsOn ?? 1
  const { days, hour, until } = useMemo(
    () => buildSchedule(events, date, view === "week" ? "week" : "day", weekStart, timeZone, locale),
    [events, date, view, weekStart, timeZone, locale],
  )
  const selected = hasSelection ? days.find((day) => day.selected) : undefined
  const active = selected && chosen?.day === civilDay(selected.date) ? chosen.id : undefined
  function select(next: Date, id?: string) {
    if (value === undefined) setLocalDay(next)
    setChosen(id ? { day: civilDay(next), id } : undefined)
    onValueChange?.(next)
  }
  function switchView(next: string) {
    const tab = views.find((option) => option === next)
    if (!tab) return
    if (controlledView === undefined) setLocalView(tab)
    onViewChange?.(tab)
  }
  const week = view === "week"
  const previous = adjacentDate(date, view, weekStart, -1, props)
  const next = adjacentDate(date, view, weekStart, 1, props)
  const range = new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).formatRange(
    days[0].date,
    days[days.length - 1].date,
  )

  return (
    <div className={clsx("limo-event-calendar", "limo-schedule", className)} dir={props.dir}>
      <div className="limo-schedule-bar">
        <Segmented
          aria-label={copy.view}
          value={view}
          options={views.map((value) => ({ value, label: copy[value] }))}
          onValueChange={switchView}
        />
        {timeZoneOptions?.length && onTimeZoneChange ? (
          <Select
            aria-label={copy.zone}
            value={timeZone}
            options={timeZoneOptions}
            onValueChange={onTimeZoneChange}
          />
        ) : (
          <Text size="sm" tone="muted">
            {timeZone}
          </Text>
        )}
      </div>
      <AdaptiveHeight>
        {view === "month" ? (
          <Calendar {...calendar} value={selection} onValueChange={select} />
        ) : (
          <>
            <div className="limo-schedule-nav">
              <Button
                iconOnly
                variant="ghost"
                aria-label={week ? copy.previousWeek : copy.previousDay}
                disabled={!previous}
                onClick={() => previous && select(previous)}
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </Button>
              <strong aria-live="polite">{range}</strong>
              <Button
                iconOnly
                variant="ghost"
                aria-label={week ? copy.nextWeek : copy.nextDay}
                disabled={!next}
                onClick={() => next && select(next)}
              >
                <ChevronRight size={16} aria-hidden="true" />
              </Button>
            </div>
            <div
              role="region"
              aria-label={copy.schedule}
              className="limo-schedule-scroll"
              tabIndex={0}
              onScroll={({ currentTarget }) => {
                // Reposition labels inside their existing event. Do not re-render the grid on scroll.
                currentTarget.style.setProperty(
                  "--schedule-offset",
                  Math.abs(currentTarget.scrollLeft) + "px",
                )
              }}
            >
              <div style={{ "--hours": until - hour } as CSSProperties}>
                <div className="limo-schedule-hours" aria-hidden="true">
                  <span className="limo-schedule-corner">{copy.date}</span>
                  {Array.from({ length: until - hour }, (_, i) => (
                    <span key={i}>{hour + i < 24 ? String(hour + i).padStart(2, "0") + ":00" : "—"}</span>
                  ))}
                </div>
                {days.map((day) => (
                  <ScheduleRow
                    key={+day.date}
                    day={day}
                    hour={hour}
                    until={until}
                    timeZone={timeZone}
                    active={active}
                    isSelected={day === selected}
                    disabled={disabled(day.date, props)}
                    onSelect={select}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </AdaptiveHeight>
      <ScheduleAgenda day={selected} active={active} agendaLabel={agendaLabel} emptyLabel={emptyLabel} />
    </div>
  )
}
