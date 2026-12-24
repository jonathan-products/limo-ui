import type { Labels } from "react-day-picker"
import { enUS, zhCN } from "react-day-picker/locale"
import { EventCalendar, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  empty: "No events",
  agenda: "Agenda",

  review: "Review the brief",
  studio: "09:30 · Studio",
  demo: "Design demo",
  room: "13:00 · Review room",
  handoff: "Project handoff",
  studio2: "11:30 · Studio",
}
const messages = {
  en,
  "zh-CN": {
    empty: "没有事件",
    agenda: "日程",

    review: "审阅简报",
    studio: "09:30 · 工作室",
    demo: "设计演示",
    room: "13:00 · 评审室",
    handoff: "项目交接",
    studio2: "11:30 · 工作室",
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

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const events = [
    { id: "review", title: copy.review, date: new Date(2026, 11, 16), details: copy.studio },
    { id: "demo", title: copy.demo, date: new Date(2026, 11, 16), details: copy.room },
    { id: "handoff", title: copy.handoff, date: new Date(2026, 11, 19), details: copy.studio2 },
  ]
  return (
    <EventCalendar
      defaultValue={events[0].date}
      events={events}
      emptyLabel={copy.empty}
      agendaLabel={copy.agenda}
      locale={locale === "zh-CN" ? zhCN : enUS}
      labels={locale === "zh-CN" ? zhLabels : undefined}
    />
  )
}
