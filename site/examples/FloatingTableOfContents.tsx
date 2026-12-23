import { useId, useRef } from "react"
import { FloatingTableOfContents, Heading, Text, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  toc: "On this page",

  overview: "Overview",
  intro: "The resource library brings files and reference notes together in one place.",
  access: "Access",
  invite: "Invite each teammate using the role that matches their responsibilities.",
  history: "History",
  log: "Find changes to workspace access in the activity log.",
  article: "Sample article",
}
const messages = {
  en,
  "zh-CN": {
    toc: "本页目录",

    overview: "概览",
    intro: "资源库将文件和参考笔记汇集在一起。",
    access: "访问权限",
    invite: "根据每位团队成员的职责邀请并分配相应角色。",
    history: "历史记录",
    log: "在活动日志中查找工作区访问权限变更。",
    article: "示例文章",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const prefix = useId()
  const root = useRef<HTMLDivElement>(null)
  const sections = [
    [copy.overview, copy.intro],
    [copy.access, copy.invite],
    [copy.history, copy.log],
  ]
  const items = sections.map(([label], index) => ({ id: `${prefix}-${index}`, label }))
  return (
    <div
      ref={root}
      tabIndex={0}
      role="region"
      aria-label={copy.article}
      style={{ maxHeight: "10rem", overflow: "auto", scrollbarGutter: "stable" }}
    >
      <FloatingTableOfContents label={copy.toc} scrollRoot={root} items={items} />
      {sections.map(([label, description], index) => (
        <section key={items[index].id} style={{ minHeight: "8rem" }}>
          <Heading
            id={items[index].id}
            level={3}
            size="sm"
            tabIndex={-1}
            style={{ scrollMarginTop: "3rem" }}
          >
            {label}
          </Heading>
          <Text size="sm">{description}</Text>
        </section>
      ))}
    </div>
  )
}
