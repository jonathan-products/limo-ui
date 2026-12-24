import type { Labels } from "react-day-picker"
import { defaultDateLib } from "react-day-picker"
import { enUS, zhCN } from "react-day-picker/locale"
import {
  DateRangeComparison,
  type DateRangeComparisonValue,
  type DateRangePickerValue,
  type DateRangeComparisonMessages,
  type DateRangePickerMessages,
  useLimoLocale,
  type LimoLocale,
} from "@limo-ui/react"

const march = (day: number) => new Date(2026, 2, day)

const visits = [72, 196, 203, 218, 194, 176, 86]
const trials = [8, 27, 29, 24, 21, 19, 12]

function total({ from, to }: DateRangePickerValue, counts: readonly number[], format: Intl.NumberFormat) {
  const days = defaultDateLib.differenceInCalendarDays(to, from) + 1
  const weeks = Math.floor(days / 7)
  let sum = weeks * counts.reduce((amount, day) => amount + day, 0)
  for (let i = 0; i < days % 7; i += 1) sum += counts[(from.getDay() + i) % 7]
  return format.format(sum)
}

function getMetrics({ range, comparisonRange }: DateRangeComparisonValue, locale: LimoLocale) {
  const format = new Intl.NumberFormat(locale)
  const copy = metricMessages[locale]
  if (!range) return []
  return [
    {
      id: "visits",
      label: copy.visits,
      current: total(range, visits, format),
      comparison: comparisonRange ? total(comparisonRange, visits, format) : null,
    },
    {
      id: "trials",
      label: copy.trials,
      current: total(range, trials, format),
      comparison: comparisonRange ? total(comparisonRange, trials, format) : null,
    },
  ]
}

const metricMessages = {
  en: { visits: "Visits", trials: "Trial starts" },
  "zh-CN": { visits: "访问量", trials: "开始试用" },
} satisfies Record<LimoLocale, Record<"visits" | "trials", string>>
const messages = {
  en: {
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
  },
  "zh-CN": {
    label: "日期范围对比",
    compareWith: "对比",
    previousPeriod: "上一时段",
    previousYear: "上一年",
    off: "关闭",
    comparisonOff: "已关闭对比",
    comparisonRange: "对比范围",
    unavailable: "无对比范围",
    metrics: "指标",
    current: "当前",
  },
} satisfies Record<LimoLocale, DateRangeComparisonMessages>
const pickerMessages = {
  en: {
    label: "Date range",
    placeholder: "Choose dates",
    start: "Start date",
    end: "End date",
    emptyDate: "—",
    apply: "Apply",
    cancel: "Cancel",
    unavailable: "That range includes an unavailable date.",
  },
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
    <DateRangeComparison
      defaultRange={{ from: march(11), to: march(14) }}
      today={march(9)}
      locale={locale === "zh-CN" ? zhCN : enUS}
      labels={locale === "zh-CN" ? zhLabels : undefined}
      messages={messages[locale]}
      pickerMessages={pickerMessages[locale]}
      getMetrics={(value) => getMetrics(value, locale)}
    />
  )
}
