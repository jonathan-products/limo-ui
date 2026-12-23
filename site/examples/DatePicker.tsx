import type { Labels } from "react-day-picker"
import { enUS, zhCN } from "react-day-picker/locale"
import { DatePicker, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  publish: "Publish date",
  placeholder: "Choose a date",
  clear: "Clear selection",
}
const messages = {
  en,
  "zh-CN": {
    publish: "发布日期",
    placeholder: "选择日期",
    clear: "清除",
  },
} satisfies Record<LimoLocale, typeof en>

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

export default function DatePickerExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <DatePicker
      label={copy.publish}
      disabled={{ dayOfWeek: [0, 6] }}
      locale={locale === "zh-CN" ? zhCN : enUS}
      labels={locale === "zh-CN" ? zhLabels : undefined}
      placeholder={copy.placeholder}
      clearLabel={copy.clear}
    />
  )
}
