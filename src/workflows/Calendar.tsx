"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"
import { zhCN } from "react-day-picker/locale"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useState } from "react"
import { clsx } from "clsx"
import { DayPicker, type PropsBase, type Modifiers } from "react-day-picker"
import { calendarClassNames } from "./calendar-shared.js"

const en = {
  today: "Today",
  selected: "selected",
  next: "Go to the Next Month",
  previous: "Go to the Previous Month",
  nav: "",
}
const copy = {
  en,
  "zh-CN": {
    today: "今天",
    selected: "已选中",
    next: "前往下个月",
    previous: "前往上个月",
    nav: "日历导航",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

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

function Months({ children, ...props }: React.ComponentPropsWithoutRef<"div">) {
  return (
    <div {...props}>
      <AdaptiveHeight>{children}</AdaptiveHeight>
    </div>
  )
}

export function Calendar({
  value,
  defaultValue,
  onValueChange,
  className,
  defaultMonth,
  labels,
  locale: callerLocale,
  ...props
}: CalendarProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const calendarLocale = callerLocale ?? (locale === "zh-CN" ? zhCN : undefined)
  const [localDate, setLocalDate] = useState(defaultValue)
  const selected = value === undefined ? localDate : (value ?? undefined)
  // A numeric day matches the visible button label for speech-input users, unlike "11th".
  const dayName = new Intl.DateTimeFormat(calendarLocale?.code ?? "en-US", { dateStyle: "full" })
  return (
    <DayPicker
      {...props}
      locale={calendarLocale}
      labels={{
        ...(locale === "zh-CN"
          ? {
              labelNext: () => m.next,
              labelPrevious: () => m.previous,
              labelNav: () => m.nav,
              labelGridcell: (date: Date, modifiers?: Modifiers) =>
                [modifiers?.today && m.today, dayName.format(date)].filter(Boolean).join("，"),
            }
          : {}),
        labelDayButton: (date, modifiers) =>
          [modifiers.today && m.today, dayName.format(date), modifiers.selected && m.selected]
            .filter(Boolean)
            .join(locale === "zh-CN" ? "，" : ", "),
        ...labels,
      }}
      classNames={calendarClassNames}
      components={{ Months }}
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
