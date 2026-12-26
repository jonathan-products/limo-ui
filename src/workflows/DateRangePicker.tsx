"use client"

import { useMemo, useRef, useState } from "react"
import {
  DayPicker,
  defaultDateLib,
  isDateInterval,
  isDateRange,
  rangeContainsModifiers,
  type DateRange,
  type Matcher,
  type PropsBase,
} from "react-day-picker"
import { CalendarDays, ChevronDown } from "lucide-react"
import { clsx } from "clsx"
import { Button } from "../controls/actions.js"
import { TouchSheet, useSheetPresentation } from "../overlays/TouchSheet.js"
import { Popover, type OverlayPresentation } from "../overlays/anchored.js"
import { calendarClassNames } from "./calendar-shared.js"

export interface DateRangePickerValue {
  from: Date
  to: Date
}

export interface DateRangePickerMessages {
  label: string
  placeholder: string
  start: string
  end: string
  emptyDate: string
  apply: string
  cancel: string
  unavailable: string
}

export interface DateRangePickerProps extends Pick<
  PropsBase,
  "defaultMonth" | "startMonth" | "endMonth" | "today" | "locale" | "labels" | "weekStartsOn" | "dir"
> {
  /** Inclusive local calendar days. Pass null for a controlled empty value. */
  value?: DateRangePickerValue | null
  defaultValue?: DateRangePickerValue
  /** Fires only when the user applies a complete range. */
  onValueChange?: (value: DateRangePickerValue) => void
  /** Unavailable days cannot be endpoints or fall inside an applied range. */
  disabledDates?: PropsBase["disabled"]
  messages?: Partial<DateRangePickerMessages>
  /** Responsive uses a bottom sheet on coarse pointers. The default is a popover. */
  presentation?: OverlayPresentation
  className?: string
}

const defaultMessages: DateRangePickerMessages = {
  label: "Date range",
  placeholder: "Choose dates",
  start: "Start date",
  end: "End date",
  emptyDate: "—",
  apply: "Apply",
  cancel: "Cancel",
  unavailable: "That range includes an unavailable date.",
}

function localDay(date: Date) {
  const day = new Date(date)
  day.setHours(0, 0, 0, 0)
  return day
}

function normalizeRange(value?: DateRangePickerValue | null) {
  if (!value) return undefined
  const from = localDay(value.from)
  const to = localDay(value.to)
  if (!Number.isFinite(+from) || !Number.isFinite(+to)) return undefined
  return from > to ? { from: to, to: from } : { from, to }
}

function normalizeDisabledMatcher(matcher: Matcher): Matcher {
  // DayPicker checks a partial range as one day in the grid but skips it in range validation.
  if (isDateRange(matcher)) {
    if (!matcher.from || !matcher.to) return matcher.from ?? matcher.to ?? false
    return Number.isFinite(+matcher.from) && Number.isFinite(+matcher.to) ? matcher : false
  }
  if (isDateInterval(matcher) && matcher.before > matcher.after) {
    // A forward interval excludes both endpoints. Avoid passing a reversed range when no day is inside.
    const from = defaultDateLib.addDays(localDay(matcher.after), 1)
    const to = defaultDateLib.addDays(localDay(matcher.before), -1)
    return defaultDateLib.differenceInCalendarDays(to, from) >= 0 ? { from, to } : false
  }
  return matcher
}

function DraftDates({
  range,
  dates,
  words,
  unavailable,
}: {
  range?: DateRange
  dates: Intl.DateTimeFormat
  words: DateRangePickerMessages
  unavailable: boolean
}) {
  return (
    <div className="limo-date-range-status" role="status">
      <dl className="limo-date-range-dates">
        <div>
          <dt>{words.start}</dt>
          <dd>{range?.from ? dates.format(range.from) : words.emptyDate}</dd>
        </div>
        <div>
          <dt>{words.end}</dt>
          <dd>{range?.to ? dates.format(range.to) : words.emptyDate}</dd>
        </div>
      </dl>
      {unavailable && <p>{words.unavailable}</p>}
    </div>
  )
}

export function DateRangePicker({
  value,
  defaultValue,
  onValueChange,
  defaultMonth,
  disabledDates,
  labels,
  messages,
  className,
  presentation,
  ...calendarProps
}: DateRangePickerProps) {
  const words = { ...defaultMessages, ...messages }
  const dates = new Intl.DateTimeFormat(calendarProps.locale?.code ?? "en-US", { dateStyle: "medium" })
  const dayNames = new Intl.DateTimeFormat(calendarProps.locale?.code ?? "en-US", { dateStyle: "full" })
  const [local, setLocal] = useState(() => normalizeRange(defaultValue))
  const committed = value === undefined ? local : normalizeRange(value)
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<DateRange>()
  const [blocked, setBlocked] = useState(false)
  const popup = useRef<HTMLDivElement>(null)
  const disabled = useMemo(() => {
    if (disabledDates === undefined) return undefined
    return Array.isArray(disabledDates)
      ? disabledDates.map(normalizeDisabledMatcher)
      : normalizeDisabledMatcher(disabledDates)
  }, [disabledDates])
  // DayPicker manages the active day; focus that same button when the popup opens.
  const [initialFocus] = useState(() => ({
    get current() {
      return (
        popup.current?.querySelector<HTMLButtonElement>('.limo-calendar-day_button[tabindex="0"]') ?? null
      )
    },
  }))
  const complete = draft?.from && draft.to ? { from: draft.from, to: draft.to } : undefined
  const unavailable = Boolean(complete && disabled && rangeContainsModifiers(complete, disabled))

  function changeOpen(next: boolean) {
    if (next) {
      setDraft(committed)
      setBlocked(false)
    }
    setOpen(next)
  }

  function select(next: DateRange, day: Date) {
    if (!draft?.from || draft.to) {
      setDraft({ from: day, to: undefined })
      setBlocked(false)
      return
    }
    setDraft(next)
    setBlocked(!next.to)
  }

  function apply() {
    if (!complete || unavailable) return
    const applied = { from: localDay(complete.from), to: localDay(complete.to) }
    if (value === undefined) setLocal(applied)
    setOpen(false)
    onValueChange?.({ from: new Date(applied.from), to: new Date(applied.to) })
  }

  const sheet = useSheetPresentation(presentation)
  const Surface = sheet ? TouchSheet : Popover
  const actions = (
    <div className="limo-date-range-actions" dir={calendarProps.dir}>
      <Button variant="secondary" onClick={() => changeOpen(false)}>
        {words.cancel}
      </Button>
      <Button disabled={!complete || unavailable} onClick={apply}>
        {words.apply}
      </Button>
    </div>
  )
  return (
    <Surface
      ref={popup}
      title={words.label}
      open={open}
      onOpenChange={changeOpen}
      initialFocus={initialFocus}
      className="limo-date-range-popover"
      {...(sheet ? { footer: actions } : { align: "start" as const })}
      trigger={
        <Button
          variant="secondary"
          className={clsx("limo-date-range-trigger", className)}
          dir={calendarProps.dir}
        >
          <CalendarDays size={16} aria-hidden />
          <span>
            <span>{words.label}</span>{" "}
            <strong>
              {committed ? dates.formatRange(committed.from, committed.to) : words.placeholder}
            </strong>
          </span>
          <ChevronDown size={14} aria-hidden />
        </Button>
      }
    >
      <div className="limo-date-range-content" dir={calendarProps.dir}>
        <DraftDates range={draft} dates={dates} words={words} unavailable={blocked || unavailable} />
        <DayPicker
          {...calendarProps}
          mode="range"
          required
          fixedWeeks
          excludeDisabled
          selected={draft}
          disabled={disabled}
          defaultMonth={committed?.from ?? defaultMonth}
          onSelect={select}
          classNames={calendarClassNames}
          className="limo-calendar limo-date-range-calendar"
          labels={{
            labelDayButton: (date, modifiers) =>
              [
                modifiers.today && "Today",
                dayNames.format(date),
                modifiers.range_start && words.start,
                modifiers.range_end && words.end,
              ]
                .filter(Boolean)
                .join(", "),
            ...labels,
          }}
        />
        {!sheet && actions}
      </div>
    </Surface>
  )
}
