import { GanttTimeline, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  empty: "No scheduled tasks",

  research: "Research",
  researchDesc: "Gather requirements and review references.",
  design: "Design",
  designDesc: "Prepare the first draft.",
  review: "Review",
  reviewDesc: "Collect feedback and resolve open comments.",
}
const messages = {
  en,
  "zh-CN": {
    empty: "没有计划任务",

    research: "调研",
    researchDesc: "收集需求并审阅参考资料。",
    design: "设计",
    designDesc: "准备初稿。",
    review: "审阅",
    reviewDesc: "收集反馈并解决未处理的评论。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const tasks = [
    {
      id: "research",
      title: copy.research,
      start: "2026-12-08",
      end: "2026-12-11",
      description: copy.researchDesc,
    },
    {
      id: "design",
      title: copy.design,
      start: "2026-12-12",
      end: "2026-12-16",
      description: copy.designDesc,
    },
    {
      id: "review",
      title: copy.review,
      start: "2026-12-15",
      end: "2026-12-18",
      description: copy.reviewDesc,
    },
  ]
  return <GanttTimeline tasks={tasks} emptyLabel={copy.empty} locale={locale} />
}
