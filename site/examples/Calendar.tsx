import { Calendar, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { zhCN } from "react-day-picker/locale"

const en = {
  today: "Today",
  selected: "selected",
  previous: "Go to the Previous Month",
  next: "Go to the Next Month",
  nav: "Calendar navigation",
  month: "Choose the Month",
  year: "Choose the Year",
}
const messages = {
  en,
  "zh-CN": {
    today: "今天",
    selected: "已选择",
    previous: "上个月",
    next: "下个月",
    nav: "日历导航",
    month: "选择月份",
    year: "选择年份",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Calendar
      defaultValue={new Date()}
      locale={locale === "zh-CN" ? zhCN : undefined}
      labels={
        locale === "zh-CN"
          ? {
              labelPrevious: () => copy.previous,
              labelNext: () => copy.next,
              labelNav: () => copy.nav,
              labelGrid: (date) =>
                new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date),
              labelWeekday: (date) => new Intl.DateTimeFormat(locale, { weekday: "long" }).format(date),
              labelMonthDropdown: () => copy.month,
              labelYearDropdown: () => copy.year,
              labelGridcell: (date, modifiers) =>
                [
                  modifiers?.today && copy.today,
                  new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date),
                ]
                  .filter(Boolean)
                  .join("，"),
              labelDayButton: (date, modifiers) =>
                [
                  modifiers?.today && copy.today,
                  new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date),
                  modifiers.selected && copy.selected,
                ]
                  .filter(Boolean)
                  .join("，"),
            }
          : undefined
      }
    />
  )
}
