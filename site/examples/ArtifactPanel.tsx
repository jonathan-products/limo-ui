import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { ArtifactPanel, type ArtifactRecord } from "@limo-ui/react"

const en = {
  summary: "Research summary",
  tokens: "Token values",
  content:
    "Three themes passed the first review. Focus rings stayed visible across the light and dark samples.",
  label: "Research artifacts",
}
const copy = {
  en,
  "zh-CN": {
    summary: "研究摘要",
    tokens: "令牌值",
    content: "三个主题通过初次评审。浅色及深色示例中的焦点环始终可见。",
    label: "研究制品",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const artifacts: ArtifactRecord[] = [
  {
    id: "summary",
    title: "Research summary",
    kind: "text",
    content:
      "Three themes passed the first review. Focus rings stayed visible across the light and dark samples.",
  },
  {
    id: "tokens",
    title: "Token values",
    kind: "code",
    filename: "tokens.css",
    language: "CSS",
    content: "--limo-unit: 4px;\n--limo-rounding: 1.25;",
  },
]

export default function ArtifactPanelExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  return (
    <ArtifactPanel
      label={text.label}
      artifacts={artifacts.map((artifact) =>
        artifact.kind === "text"
          ? { ...artifact, title: text.summary, content: text.content }
          : { ...artifact, title: text.tokens },
      )}
    />
  )
}
