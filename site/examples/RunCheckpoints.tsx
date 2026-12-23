import { useState } from "react"
import { useLimoLocale, type LimoLocale, RunCheckpoints } from "@limo-ui/react"

const entries = [
  { id: "brief", title: "Brief loaded", description: "Reference files are ready." },
  { id: "outline", title: "Outline drafted", description: "Three sections are ready for review." },
]

const en = {
  brief: "Brief loaded",
  briefDetail: "Reference files are ready.",
  outline: "Outline drafted",
  outlineDetail: "Three sections are ready for review.",
}
const copy = {
  en,
  "zh-CN": {
    brief: "已加载简报",
    briefDetail: "参考文件已准备就绪。",
    outline: "已起草提纲",
    outlineDetail: "三个章节已准备好审查。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const [current, setCurrent] = useState("outline")
  return (
    <RunCheckpoints
      checkpoints={entries.map((entry) => ({
        ...entry,
        title: entry.id === "brief" ? messages.brief : messages.outline,
        description: entry.id === "brief" ? messages.briefDetail : messages.outlineDetail,
        current: entry.id === current,
      }))}
      onRestore={setCurrent}
    />
  )
}
