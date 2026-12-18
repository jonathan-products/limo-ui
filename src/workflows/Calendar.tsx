"use client"

import { useState } from "react"
import { clsx } from "clsx"
import { DayPicker, getDefaultClassNames, type PropsBase } from "react-day-picker"

export interface CalendarProps extends Pick<
  PropsBase,
  | "month"
  | "defaultMonth"
  | "onMonthChange"
  | "startMonth"
  | "endMonth"
  | "weekStartsOn"
  | "locale"
  | "labels"
  | "today"
  | "showOutsideDays"
  | "disabled"
  | "dir"
  | "className"
> {
  /** Pass null for a controlled calendar without a selection. */
  value?: Date | null
  defaultValue?: Date
  onValueChange?: (date: Date) => void
}

// Avoid picking up a host application's global DayPicker theme.
const classNames = Object.fromEntries(
  Object.keys(getDefaultClassNames()).map((slot) => [slot, `limo-calendar-${slot}`]),
)

export function Calendar({
  value,
  defaultValue,
  onValueChange,
  className,
  defaultMonth,
  labels,
  ...props
}: CalendarProps) {
  const [localDate, setLocalDate] = useState(defaultValue)
  const selected = value === undefined ? localDate : (value ?? undefined)
  // A numeric day matches the visible button label for speech-input users, unlike "11th".
  const dayName = new Intl.DateTimeFormat(props.locale?.code ?? "en-US", { dateStyle: "full" })
  return (
    <DayPicker
      {...props}
      labels={{
        labelDayButton: (date, modifiers) =>
          [modifiers.today && "Today", dayName.format(date), modifiers.selected && "selected"]
            .filter(Boolean)
            .join(", "),
        ...labels,
      }}
      classNames={classNames}
      className={clsx("limo-calendar", className)}
      mode="single"
      required
      selected={selected}
      defaultMonth={defaultMonth ?? selected}
      onSelect={(date) => {
        if (value === undefined) setLocalDate(date)
        onValueChange?.(date)
      }}
    />
  )
}
