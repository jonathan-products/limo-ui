import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { KnowledgeBaseBrowser, type KnowledgeDocument } from "@limo-ui/react"
import { useState } from "react"

const en = {
  label: "Team knowledge base",
  motion: "Motion guide",
  motionDescription: "Transitions, delays and reduced motion.",
  a11y: "Keyboard patterns",
  a11yDescription: "Arrow navigation and focus restoration.",
  release: "Release checklist",
  releaseDescription: "Review prototypes before promoting them.",
  selected: "Selected",
  design: "Design",
  operations: "Operations",
}
const copy = {
  en,
  "zh-CN": {
    label: "团队知识库",
    motion: "动效指南",
    motionDescription: "过渡、延迟和减少动效。",
    a11y: "键盘交互模式",
    a11yDescription: "方向键导航与焦点恢复。",
    release: "发布检查清单",
    releaseDescription: "推广前先审查原型。",
    selected: "已选择",
    design: "设计",
    operations: "运营",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const documents: KnowledgeDocument[] = [
  {
    id: "motion",
    title: "Motion guide",
    collection: "Design",
    description: "Transitions, delays and reduced motion.",
  },
  {
    id: "a11y",
    title: "Keyboard patterns",
    collection: "Design",
    description: "Arrow navigation and focus restoration.",
  },
  {
    id: "release",
    title: "Release checklist",
    collection: "Operations",
    description: "Review prototypes before promoting them.",
  },
]

export default function KnowledgeBaseBrowserExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  const [selectedId, setSelectedId] = useState<string>()
  const localized = documents.map((doc) => ({
    ...doc,
    collectionLabel: doc.collection === "Design" ? text.design : text.operations,
    searchAliases:
      doc.id === "motion"
        ? [
            copy.en.motion,
            copy.en.motionDescription,
            copy["zh-CN"].motion,
            copy["zh-CN"].motionDescription,
            copy.en.design,
            copy["zh-CN"].design,
          ]
        : doc.id === "a11y"
          ? [
              copy.en.a11y,
              copy.en.a11yDescription,
              copy["zh-CN"].a11y,
              copy["zh-CN"].a11yDescription,
              copy.en.design,
              copy["zh-CN"].design,
            ]
          : [
              copy.en.release,
              copy.en.releaseDescription,
              copy["zh-CN"].release,
              copy["zh-CN"].releaseDescription,
              copy.en.operations,
              copy["zh-CN"].operations,
            ],
    title: doc.id === "motion" ? text.motion : doc.id === "a11y" ? text.a11y : text.release,
    description:
      doc.id === "motion"
        ? text.motionDescription
        : doc.id === "a11y"
          ? text.a11yDescription
          : text.releaseDescription,
  }))
  const selected = localized.find((doc) => doc.id === selectedId)
  return (
    <>
      <KnowledgeBaseBrowser
        includeMetadataInName
        label={text.label}
        documents={localized}
        onSelect={(doc) => setSelectedId(doc.id)}
      />
      {selected && (
        <div role="status">
          {text.selected} {selected.title}
        </div>
      )}
    </>
  )
}
