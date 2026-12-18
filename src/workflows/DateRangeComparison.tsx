"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"

import { useId, useState, type ReactNode } from "react"
import { clsx } from "clsx"
import { defaultDateLib } from "react-day-picker"
import { Select } from "../controls/choices.js"
import { DateRangePicker, type DateRangePickerProps, type DateRangePickerValue } from "./DateRangePicker.js"

export type DateRangeComparisonMode = "previous-period" | "previous-year" | "off"

export interface DateRangeComparisonValue {
  range: DateRangePickerValue | null
  mode: DateRangeComparisonMode
  comparisonRange: DateRangePickerValue | null
}

export interface DateRangeComparisonMetric {
  id: string
  label: ReactNode
  current: ReactNode
  comparison?: ReactNode
}

export interface DateRangeComparisonMessages {
  label: string
  compareWith: string
  previousPeriod: string
  previousYear: string
  off: string
  comparisonOff: string
  comparisonRange: string
  unavailable: string
  metrics: string
  current: string
}

export interface DateRangeComparisonProps extends Omit<
  DateRangePickerProps,
  "value" | "defaultValue" | "onValueChange" | "messages" | "className"
> {
  /** Inclusive local calendar days. Pass null to control an empty selection. */
  range?: DateRangePickerValue | null
  defaultRange?: DateRangePickerValue
  /**
   * Previous period immediately precedes the current range and has the same number of days.
   * Previous year shifts each endpoint one year and clamps Feb 29 to Feb 28 where needed.
   */
  mode?: DateRangeComparisonMode
  defaultMode?: DateRangeComparisonMode
  /** Receives the proposed committed range and its comparison on Apply or a mode change. */
  onValueChange?: (value: DateRangeComparisonValue) => void
  /** Return metrics already available for the committed ranges. */
  getMetrics?: (value: DateRangeComparisonValue) => readonly DateRangeComparisonMetric[]
  messages?: Partial<DateRangeComparisonMessages>
  pickerMessages?: DateRangePickerProps["messages"]
  className?: string
}

const defaultMessages: DateRangeComparisonMessages = {
  label: "Date range comparison",
  compareWith: "Compare with",
  previousPeriod: "Previous period",
  previousYear: "Previous year",
  off: "Off",
  comparisonOff: "Comparison off",
  comparisonRange: "Comparison range",
  unavailable: "No comparison range",
  metrics: "Metrics",
  current: "Current",
}

function normalizeRange(range?: DateRangePickerValue | null): DateRangePickerValue | null {
  if (!range) return null
  const from = defaultDateLib.startOfDay(range.from)
  const to = defaultDateLib.startOfDay(range.to)
  if (!Number.isFinite(+from) || !Number.isFinite(+to)) return null
  return from <= to ? { from, to } : { from: to, to: from }
}

function comparisonValue(
  input: DateRangePickerValue | null | undefined,
  mode: DateRangeComparisonMode,
): DateRangeComparisonValue {
  const range = normalizeRange(input)
  if (!range || mode === "off") return { range, mode, comparisonRange: null }
  const { from, to } = range
  if (mode === "previous-year") {
    const comparisonRange = normalizeRange({
      from: defaultDateLib.addYears(from, -1),
      to: defaultDateLib.addYears(to, -1),
    })
    return { range, mode, comparisonRange }
  }
  const days = defaultDateLib.differenceInCalendarDays(to, from) + 1
  const comparisonRange = normalizeRange({
    from: defaultDateLib.addDays(from, -days),
    to: defaultDateLib.addDays(from, -1),
  })
  return { range, mode, comparisonRange }
}

function ComparisonMetrics({
  metrics,
  words,
  comparisonLabel,
}: {
  metrics: readonly DateRangeComparisonMetric[]
  words: DateRangeComparisonMessages
  comparisonLabel?: string
}) {
  if (!metrics.length) return null
  return (
    <ul className="limo-date-comparison-metrics" role="list" aria-label={words.metrics}>
      {metrics.map((metric) => (
        <li key={metric.id}>
          <strong>{metric.label}</strong>
          <dl>
            <div>
              <dt>{words.current}</dt>
              <dd>{metric.current}</dd>
            </div>
            {comparisonLabel && metric.comparison != null && (
              <div>
                <dt>{comparisonLabel}</dt>
                <dd>{metric.comparison}</dd>
              </div>
            )}
          </dl>
        </li>
      ))}
    </ul>
  )
}

export function DateRangeComparison({
  range,
  defaultRange,
  mode,
  defaultMode = "previous-period",
  onValueChange,
  getMetrics,
  messages,
  pickerMessages,
  className,
  ...pickerProps
}: DateRangeComparisonProps) {
  const words = { ...defaultMessages, ...messages }
  const modeId = useId()
  const [localRange, setLocalRange] = useState(() => normalizeRange(defaultRange))
  const [localMode, setLocalMode] = useState(defaultMode)
  const state = comparisonValue(range === undefined ? localRange : range, mode ?? localMode)
  const { comparisonRange } = state
  const options = [
    { value: "previous-period", label: words.previousPeriod },
    { value: "previous-year", label: words.previousYear },
    { value: "off", label: words.off },
  ] as const
  const activeLabel = state.mode === "previous-year" ? words.previousYear : words.previousPeriod
  const dates = new Intl.DateTimeFormat(pickerProps.locale?.code ?? "en-US", { dateStyle: "medium" })
  const metrics = state.range && getMetrics ? getMetrics(state) : []

  function changeRange(next: DateRangePickerValue) {
    if (range === undefined) setLocalRange(next)
    onValueChange?.(comparisonValue(next, state.mode))
  }

  function changeMode(value: string) {
    const next = options.find((option) => option.value === value)?.value
    if (!next || next === state.mode) return
    if (mode === undefined) setLocalMode(next)
    onValueChange?.(comparisonValue(state.range, next))
  }

  return (
    <section
      className={clsx("limo-date-range-comparison", className)}
      aria-label={words.label}
      dir={pickerProps.dir}
    >
      <AdaptiveHeight contentClassName="limo-date-comparison-layout">
        <div className="limo-date-comparison-controls">
          <DateRangePicker
            {...pickerProps}
            value={state.range}
            onValueChange={changeRange}
            messages={pickerMessages}
          />
          <div className="limo-date-comparison-mode">
            <span id={modeId}>{words.compareWith}</span>
            <Select
              aria-labelledby={modeId}
              value={state.mode}
              options={options}
              onValueChange={changeMode}
              dir={pickerProps.dir}
            />
          </div>
        </div>
        <div
          className="limo-date-comparison-status"
          role="status"
          aria-atomic="true"
          data-comparing={!!comparisonRange}
        >
          {comparisonRange ? (
            <>
              <span>{words.comparisonRange}</span>{" "}
              <strong>{dates.formatRange(comparisonRange.from, comparisonRange.to)}</strong>
            </>
          ) : (
            <span>{state.mode === "off" ? words.comparisonOff : words.unavailable}</span>
          )}
        </div>
        <ComparisonMetrics
          metrics={metrics}
          words={words}
          comparisonLabel={comparisonRange ? activeLabel : undefined}
        />
      </AdaptiveHeight>
    </section>
  )
}
