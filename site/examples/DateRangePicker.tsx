import type { Labels } from "react-day-picker"
import { enUS, zhCN } from "react-day-picker/locale"
import {
  DateRangePicker,
  useLimoLocale,
  type LimoLocale,
  type DateRangePickerMessages,
} from "@limo-ui/react"
const march = (day: number) => new Date(2026, 2, day)
const en = {
  label: "Date range",
  placeholder: "Choose dates",
  start: "Start date",
  end: "End date",
  emptyDate: "—",
  apply: "Apply",
  cancel: "Cancel",
  unavailable: "That range includes an unavailable date.",
}
const messages = {
  en,
  "zh-CN": {
    label: "日期范围",
    placeholder: "选择日期",
    start: "开始日期",
    end: "结束日期",
    emptyDate: "—",
    apply: "应用",
    cancel: "取消",
    unavailable: "该范围包含不可用日期。",
  },
} satisfies Record<LimoLocale, DateRangePickerMessages>
const zhDay = new Intl.DateTimeFormat("zh-CN", { dateStyle: "full" })
const zhLabels = {
  labelNav: () => "日历导航",
  labelGrid: (date) => new Intl.DateTimeFormat("zh-CN", { month: "long", year: "numeric" }).format(date),
  labelNext: () => "下个月",
  labelPrevious: () => "上个月",
  labelDayButton: (date, modifiers) =>
    [
      modifiers.today && "今天",
      zhDay.format(date),
      modifiers.selected && "已选择",
      modifiers.range_start && "开始日期",
      modifiers.range_end && "结束日期",
    ]
      .filter(Boolean)
      .join("，"),
  labelGridcell: (date) => zhDay.format(date),
  labelWeekday: (date) => new Intl.DateTimeFormat("zh-CN", { weekday: "long" }).format(date),
  labelMonthDropdown: () => "选择月份",
  labelYearDropdown: () => "选择年份",
  labelWeekNumber: (week) => `第 ${week} 周`,
  labelWeekNumberHeader: () => "周数",
} satisfies Partial<Labels>

export default function Example() {
  const { locale } = useLimoLocale()
  return (
    <DateRangePicker
      presentation="responsive"
      defaultValue={{ from: march(11), to: march(14) }}
      today={march(9)}
      disabledDates={{ dayOfWeek: [0] }}
      locale={locale === "zh-CN" ? zhCN : enUS}
      labels={locale === "zh-CN" ? zhLabels : undefined}
      messages={messages[locale]}
    />
  )
}
