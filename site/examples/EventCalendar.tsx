import { useState } from "react"
import type { Labels } from "react-day-picker"
import { enUS, zhCN } from "react-day-picker/locale"
import { EventCalendar, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  empty: "No events",
  agenda: "Agenda",

  review: "Review the brief",
  studio: "Studio 2",
  demo: "Design demo",
  room: "Review room",
  handoff: "Project handoff",
  sync: "Team sync",
  interviews: "User interviews",
  check: "Release check",
  la: "Los Angeles",
  shanghai: "Shanghai",
}
const messages = {
  en,
  "zh-CN": {
    empty: "没有事件",
    agenda: "日程",
    review: "审阅简报",
    studio: "二号工作室",
    demo: "设计演示",
    room: "评审室",
    handoff: "项目交接",
    sync: "团队例会",
    interviews: "用户访谈",
    check: "发布检查",
    la: "洛杉矶",
    shanghai: "上海",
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
  const [zone, setZone] = useState("Asia/Shanghai")
  const shift = (
    id: string,
    title: string,
    day: number,
    hour: number,
    minutes: number,
    details?: string,
  ) => {
    const date = new Date(Date.UTC(2026, 11, day, hour - 8))
    return { id, title, date, endDate: new Date(+date + minutes * 60_000), details }
  }
  const events = [
    shift("sync", copy.sync, 14, 9, 90),
    shift("interviews", copy.interviews, 15, 11, 150),
    shift("review", copy.review, 16, 9, 150, copy.studio),
    shift("demo", copy.demo, 16, 10, 180, copy.room),
    shift("handoff", copy.handoff, 16, 11, 120, copy.studio),
    shift("check", copy.check, 18, 12, 120),
  ]
  return (
    <EventCalendar
      defaultView="week"
      weekStartsOn={1}
      defaultValue={new Date(2026, 11, 16)}
      timeZone={zone}
      timeZoneOptions={[
        { value: "Asia/Shanghai", label: copy.shanghai },
        { value: "America/Los_Angeles", label: copy.la },
        { value: "UTC", label: "UTC" },
      ]}
      onTimeZoneChange={setZone}
      events={events}
      emptyLabel={copy.empty}
      agendaLabel={copy.agenda}
      locale={locale === "zh-CN" ? zhCN : enUS}
      labels={locale === "zh-CN" ? zhLabels : undefined}
    />
  )
}
