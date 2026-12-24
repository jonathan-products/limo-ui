import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Card, Badge } from "@limo-ui/react"

const en = {
  published: "Published",
  title: "Design handbook",
  desc: "Principles for building consistent interfaces.",
}
const messages = {
  en,
  "zh-CN": { published: "已发布", title: "设计手册", desc: "构建一致界面的基本原则。" },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <Card>
      <Badge tone="success">{copy.published}</Badge>
      <h2>{copy.title}</h2>
      {copy.desc}
    </Card>
  )
}
