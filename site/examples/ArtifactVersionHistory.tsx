import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ArtifactVersionHistory, type ArtifactVersion } from "@limo-ui/react"
import { useState } from "react"

const en = {
  label: "Review brief history",
  v3: "Version 3",
  v2: "Version 2",
  v1: "Version 1",
  body3: "Updated the summary with the keyboard testing results.",
  body2: "Added reduced-motion and narrow viewport testing.",
  body1: "Initial outline of the design review.",
}
const copy = {
  en,
  "zh-CN": {
    label: "评审简报历史",
    v3: "版本 3",
    v2: "版本 2",
    v1: "版本 1",
    body3: "使用键盘测试结果更新了摘要。",
    body2: "增加了减少动效和窄屏测试。",
    body1: "设计评审的初始提纲。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const versions: ArtifactVersion[] = [
  {
    id: "v3",
    title: "Version 3",
    timestamp: "11:32",
    body: "Updated the summary with the keyboard testing results.",
  },
  {
    id: "v2",
    title: "Version 2",
    timestamp: "10:15",
    body: "Added reduced-motion and narrow viewport testing.",
  },
  { id: "v1", title: "Version 1", timestamp: "09:20", body: "Initial outline of the design review." },
]

export default function ArtifactVersionHistoryExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  const [current, setCurrent] = useState("v3")
  return (
    <ArtifactVersionHistory
      label={text.label}
      versions={versions.map((version) => ({
        ...version,
        title: version.id === "v3" ? text.v3 : version.id === "v2" ? text.v2 : text.v1,
        body: version.id === "v3" ? text.body3 : version.id === "v2" ? text.body2 : text.body1,
      }))}
      currentId={current}
      onRestore={setCurrent}
    />
  )
}
