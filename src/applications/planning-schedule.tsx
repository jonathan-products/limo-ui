"use client"

import { clsx } from "clsx"
import { useState, type CSSProperties, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Heading, Link, Text } from "../foundations/layout.js"
import { Calendar, type CalendarProps } from "../workflows/Calendar.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { ScheduleGrid } from "./ScheduleGrid.js"

type ScheduleLabels = {
  noEvents: string
  agenda: string
  noTasks: string
  scheduledDays: (count: number) => string
  schedule: string
  noTimes: string
  unavailable: string
  times: string
  meetingTimes: string
}
const messages = {
  en: {
    noEvents: "No events",
    agenda: "Agenda",
    noTasks: "No scheduled tasks",
    scheduledDays: (count) => `${count} scheduled day(s)`,
    schedule: "Schedule",
    noTimes: "No times available",
    unavailable: "Unavailable",
    times: "Times",
    meetingTimes: "Meeting times",
  },
  "zh-CN": {
    noEvents: "暂无事件",
    agenda: "日程",
    noTasks: "暂无计划任务",
    scheduledDays: (count) => `计划工期 ${count} 天`,
    schedule: "安排会议",
    noTimes: "没有可用时段",
    unavailable: "不可用",
    times: "时段",
    meetingTimes: "会议时段",
  },
} satisfies Record<LimoLocale, ScheduleLabels>

const zhLabels = {
  labelGrid: (date: Date) =>
    new Intl.DateTimeFormat("zh-CN", { month: "long", year: "numeric" }).format(date),
  labelWeekday: (date: Date) => new Intl.DateTimeFormat("zh-CN", { weekday: "long" }).format(date),
}

export interface CalendarEvent {
  id: string
  title: string
  /** A civil date for all-day entries, an absolute start instant when endDate is given. */
  date: Date
  /** Exclusive end instant. A timed event appears on each day it intersects. */
  endDate?: Date
  href?: string
  details?: ReactNode
}

export interface EventCalendarProps extends CalendarProps {
  events: readonly CalendarEvent[]
  /** Provide a view or a timed event to enable the switchable schedule. */
  view?: "day" | "week" | "month"
  defaultView?: "day" | "week" | "month"
  onViewChange?: (view: "day" | "week" | "month") => void
  /** IANA time zone for timed events. Selected calendar dates remain civil dates. */
  timeZone?: string
  timeZoneOptions?: readonly { value: string; label: string }[]
  onTimeZoneChange?: (zone: string) => void
  emptyLabel?: string
  agendaLabel?: string
}

function localDateKey(date: Date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
}

export function EventCalendar(props: EventCalendarProps) {
  // A transient empty response must not unmount the schedule and its focused date.
  const [activated, setActivated] = useState(false)
  const schedule =
    activated ||
    Boolean(
      props.view ||
      props.defaultView ||
      props.timeZone ||
      props.timeZoneOptions ||
      props.events.some((event) => event.endDate),
    )
  if (schedule && !activated) setActivated(true)
  if (schedule) {
    return <ScheduleGrid {...props} timeZone={displayTimeZone(props.timeZone ?? "UTC")} />
  }
  return <MonthCalendar {...props} />
}

function MonthCalendar({
  events,
  emptyLabel,
  agendaLabel,
  value,
  defaultValue,
  onValueChange,
  className,
  ...props
}: EventCalendarProps) {
  const { locale: limoLocale } = useLimoLocale()
  const copy = messages[limoLocale]
  const agenda = agendaLabel ?? copy.agenda
  const [local, setLocal] = useState(() => defaultValue ?? new Date())
  const date = value === undefined ? local : value
  const matches = date ? events.filter((event) => localDateKey(event.date) === localDateKey(date)) : []
  return (
    <div className={clsx("limo-event-calendar", className)}>
      <Calendar
        {...props}
        labels={limoLocale === "zh-CN" && !props.locale ? { ...zhLabels, ...props.labels } : props.labels}
        value={date}
        onValueChange={(next) => {
          if (value === undefined) setLocal(next)
          onValueChange?.(next)
        }}
      />
      <section aria-label={agenda} className="limo-event-agenda">
        <Heading level={3} size="sm">
          {agenda}
        </Heading>
        <AdaptiveHeight contentClassName="limo-agenda-content">
          {date && Number.isFinite(date.getTime()) && (
            <Text size="sm" tone="muted">
              {new Intl.DateTimeFormat(
                props.locale?.code ?? (limoLocale === "zh-CN" ? limoLocale : undefined),
                { dateStyle: "long" },
              ).format(date)}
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
              {emptyLabel ?? copy.noEvents}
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

export function GanttTimeline({ tasks, emptyLabel, locale, className }: GanttTimelineProps) {
  const { locale: limoLocale } = useLimoLocale()
  const copy = messages[limoLocale]
  const rows = tasks
    .map((task) => ({ task, start: isoDay(task.start), end: isoDay(task.end) }))
    .filter(({ start, end }) => Number.isFinite(start) && Number.isFinite(end) && start <= end)
  if (!rows.length)
    return (
      <Text className={className} size="sm" tone="muted">
        {emptyLabel ?? copy.noTasks}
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
  const format = new Intl.DateTimeFormat(locale ?? (limoLocale === "zh-CN" ? limoLocale : undefined), {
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
                  {task.description ?? copy.scheduledDays((end - start) / DAY + 1)}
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
  locale,
  onSchedule,
  confirmLabel,
  emptyLabel,
  unavailableLabel,
  busy,
  className,
}: MeetingSchedulerProps) {
  const { locale: limoLocale } = useLimoLocale()
  const copy = messages[limoLocale]
  const formatLocale = locale ?? (limoLocale === "zh-CN" ? limoLocale : "en-US")
  const zone = displayTimeZone(timeZone)
  const days = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    timeZone: zone,
  })
  const options = { hour: "numeric", minute: "2-digit", timeZone: zone } as const
  const times = new Intl.DateTimeFormat(formatLocale, options)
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
    ? new Intl.DateTimeFormat(formatLocale, { ...options, timeZoneName: "shortOffset" })
    : undefined

  return (
    <div className={clsx("limo-event-calendar", className)}>
      <Calendar
        labels={limoLocale === "zh-CN" ? zhLabels : undefined}
        value={day}
        onValueChange={(next) => {
          setDate(next)
          setSelected(undefined)
        }}
      />
      <div className="limo-event-agenda">
        <Heading level={3} size="sm">
          {copy.times}
        </Heading>
        <Text size="sm" tone="muted">
          {zone}
        </Text>
        <AdaptiveHeight>
          {matches.length ? (
            <div className="limo-meeting-slots" role="group" aria-label={copy.meetingTimes}>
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
                  {slot.disabled ? ` · ${unavailableLabel ?? copy.unavailable}` : ""}
                </Button>
              ))}
            </div>
          ) : (
            <Text size="sm" tone="muted">
              {emptyLabel ?? copy.noTimes}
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
            {confirmLabel ?? copy.schedule}
          </Button>
        </div>
      </div>
    </div>
  )
}
