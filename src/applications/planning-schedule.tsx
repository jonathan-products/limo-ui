"use client"

import { clsx } from "clsx"
import { useState, type CSSProperties, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Heading, Link, Text } from "../foundations/layout.js"
import { Calendar, type CalendarProps } from "../workflows/Calendar.js"

export interface CalendarEvent {
  id: string
  title: string
  date: Date
  href?: string
  details?: ReactNode
}

export interface EventCalendarProps extends CalendarProps {
  events: readonly CalendarEvent[]
  emptyLabel?: string
  agendaLabel?: string
}

function localDateKey(date: Date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}

export function EventCalendar({
  events,
  emptyLabel = "No events",
  agendaLabel = "Agenda",
  value,
  defaultValue,
  onValueChange,
  className,
  ...props
}: EventCalendarProps) {
  const [local, setLocal] = useState(() => defaultValue ?? new Date())
  const date = value === undefined ? local : value
  const matches = date ? events.filter((event) => localDateKey(event.date) === localDateKey(date)) : []
  return (
    <div className={clsx("limo-event-calendar", className)}>
      <Calendar
        {...props}
        value={date}
        onValueChange={(next) => {
          if (value === undefined) setLocal(next)
          onValueChange?.(next)
        }}
      />
      <section aria-label={agendaLabel} className="limo-event-agenda">
        <Heading level={3} size="sm">
          {agendaLabel}
        </Heading>
        <AdaptiveHeight contentClassName="limo-agenda-content">
          {date && Number.isFinite(date.getTime()) && (
            <Text size="sm" tone="muted">
              {new Intl.DateTimeFormat(props.locale?.code, { dateStyle: "long" }).format(date)}
            </Text>
          )}
          {matches.length ? (
            <ul>
              {matches.map((event) => (
                <li key={event.id}>
                  <Text size="sm" weight="semibold">
                    {event.href ? <Link href={event.href}>{event.title}</Link> : event.title}
                  </Text>
                  {event.details != null && (
                    <Text size="sm" tone="muted">
                      {event.details}
                    </Text>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Text size="sm" tone="muted">
              {emptyLabel}
            </Text>
          )}
        </AdaptiveHeight>
      </section>
    </div>
  )
}

export interface GanttTask {
  id: string
  title: string
  /** YYYY-MM-DD, inclusive. */
  start: string
  /** YYYY-MM-DD, inclusive. */
  end: string
  description?: ReactNode
}

export interface GanttTimelineProps {
  tasks: readonly GanttTask[]
  emptyLabel?: string
  locale?: string
  className?: string
}

const DAY = 24 * 60 * 60 * 1000
function isoDay(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN
  const time = Date.parse(`${date}T00:00:00Z`)
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(date) ? time : NaN
}

export function GanttTimeline({
  tasks,
  emptyLabel = "No scheduled tasks",
  locale,
  className,
}: GanttTimelineProps) {
  const rows = tasks
    .map((task) => ({ task, start: isoDay(task.start), end: isoDay(task.end) }))
    .filter(({ start, end }) => Number.isFinite(start) && Number.isFinite(end) && start <= end)
  if (!rows.length)
    return (
      <Text className={className} size="sm" tone="muted">
        {emptyLabel}
      </Text>
    )
  const extent = rows.reduce(
    (range, row) => ({
      start: Math.min(range.start, row.start),
      end: Math.max(range.end, row.end),
    }),
    { start: Infinity, end: -Infinity },
  )
  const duration = extent.end - extent.start + DAY
  const format = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  })

  return (
    <div className={clsx("limo-gantt", className)}>
      <div className="limo-gantt-scale" aria-hidden="true">
        <span>{format.format(extent.start)}</span>
        <span>{format.format(extent.end)}</span>
      </div>
      <ol>
        {rows.map(({ task, start, end }) => (
          <li key={task.id}>
            <AdaptiveHeight>
              <details>
                <summary>
                  <strong>{task.title}</strong>
                  <span>{format.formatRange(start, end)}</span>
                </summary>
                <Text size="sm" tone="muted">
                  {task.description ?? `${(end - start) / DAY + 1} scheduled day(s)`}
                </Text>
              </details>
            </AdaptiveHeight>
            <span className="limo-gantt-track" aria-hidden="true">
              <span
                className="limo-gantt-bar"
                style={
                  {
                    "--limo-gantt-offset": `${(100 * (start - extent.start)) / duration}%`,
                    "--limo-gantt-width": `${(100 * (end - start + DAY)) / duration}%`,
                  } as CSSProperties
                }
              />
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export interface MeetingSlot {
  id: string
  /** ISO date-time with a UTC offset. */
  start: string
  end: string
  disabled?: boolean
}

export interface MeetingSchedulerProps {
  slots: readonly MeetingSlot[]
  timeZone?: string
  locale?: string
  onSchedule: (slotId: string) => void
  confirmLabel?: string
  emptyLabel?: string
  unavailableLabel?: string
  busy?: boolean
  className?: string
}

function displayTimeZone(timeZone: string | undefined) {
  try {
    return new Intl.DateTimeFormat(undefined, { timeZone }).resolvedOptions().timeZone
  } catch (error) {
    if (!(error instanceof RangeError)) throw error
    return "UTC"
  }
}

function timestamp(value: string) {
  return Number.isFinite(isoDay(value.slice(0, 10))) && /T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
    ? Date.parse(value)
    : NaN
}

function localDateAt(time: number, zone: Intl.DateTimeFormat) {
  const parts = zone.formatToParts(time)
  const part = (name: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(({ type }) => name === type)?.value)
  const date = new Date(0)
  date.setHours(12, 0, 0, 0)
  date.setFullYear(part("year"), part("month") - 1, part("day"))
  return date
}

export function MeetingScheduler({
  slots,
  timeZone,
  locale = "en-US",
  onSchedule,
  confirmLabel = "Schedule",
  emptyLabel = "No times available",
  unavailableLabel = "Unavailable",
  busy,
  className,
}: MeetingSchedulerProps) {
  const zone = displayTimeZone(timeZone)
  const days = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: zone,
  })
  const options = { hour: "numeric", minute: "2-digit", timeZone: zone } as const
  const times = new Intl.DateTimeFormat(locale, options)
  const available = slots
    .map((slot) => ({ slot, start: timestamp(slot.start), end: timestamp(slot.end) }))
    .filter(({ start, end }) => Number.isFinite(start) && Number.isFinite(end) && start < end)
    .sort((a, b) => a.start - b.start)
  const [date, setDate] = useState<Date>()
  const [selected, setSelected] = useState<string>()
  const defaultSlot = available.find(({ slot }) => !slot.disabled)
  const day = date ?? localDateAt(defaultSlot?.start ?? available[0]?.start ?? Date.now(), days)
  const matches = available.filter(
    ({ start }) => localDateKey(localDateAt(start, days)) === localDateKey(day),
  )
  const ready = matches.some(({ slot }) => slot.id === selected && !slot.disabled)
  // A fall-back transition can repeat an hour. Distinguish otherwise identical choices.
  const labels = matches.map(({ start, end }) => times.format(start) + "–" + times.format(end))
  const showOffset = new Set(labels).size !== labels.length
  const offsetTimes = showOffset
    ? new Intl.DateTimeFormat(locale, { ...options, timeZoneName: "shortOffset" })
    : undefined

  return (
    <div className={clsx("limo-event-calendar", className)}>
      <Calendar
        value={day}
        onValueChange={(next) => {
          setDate(next)
          setSelected(undefined)
        }}
      />
      <div className="limo-event-agenda">
        <Heading level={3} size="sm">
          Times
        </Heading>
        <Text size="sm" tone="muted">
          {zone}
        </Text>
        <AdaptiveHeight>
          {matches.length ? (
            <div className="limo-meeting-slots" role="group" aria-label="Meeting times">
              {matches.map(({ slot, start, end }, index) => (
                <Button
                  key={slot.id}
                  size="sm"
                  variant={slot.id === selected ? "accent" : "secondary"}
                  disabled={slot.disabled || busy}
                  aria-pressed={slot.id === selected}
                  onClick={() => setSelected(slot.id)}
                >
                  {offsetTimes ? offsetTimes.format(start) + "–" + offsetTimes.format(end) : labels[index]}
                  {slot.disabled ? ` · ${unavailableLabel}` : ""}
                </Button>
              ))}
            </div>
          ) : (
            <Text size="sm" tone="muted">
              {emptyLabel}
            </Text>
          )}
        </AdaptiveHeight>
        <div>
          <Button
            disabled={!ready}
            loading={busy}
            onClick={() => {
              if (ready && selected !== undefined) onSchedule(selected)
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
