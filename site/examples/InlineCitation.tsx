import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useRef, useState } from "react"
import { CitationClaim, InlineCitation, SourcePreview, type ResearchSource } from "@limo-ui/react"

const en = {
  stepperTitle: "Stepper notes",
  stepperExcerpt: "Keep the active marker in place while the current step changes.",
  popoverTitle: "Popup motion",
  popoverExcerpt: "Open from the trigger and let the surface grow with its content.",
  treeTitle: "Focus treatment",
  treeExcerpt: "Keep the focused row visible as the list changes.",
  handbookTitle: "Motion handbook",
  publisher: "Design library",
  location: "Page 3",
  handbookExcerpt: "Keep keyboard focus visible throughout the interaction.",
  claim1: "Keep the focus target stationary as nearby controls change.",
  claim2: "The internal handbook describes the same focus treatment.",
  label: "Design references",
}
const copy = {
  en,
  "zh-CN": {
    stepperTitle: "步骤条说明",
    stepperExcerpt: "当前步骤变化时保持活动标记位置稳定。",
    popoverTitle: "弹窗动效",
    popoverExcerpt: "从触发点打开，并让弹层随内容自然扩展。",
    treeTitle: "焦点处理",
    treeExcerpt: "列表变化时保持焦点所在行可见。",
    handbookTitle: "动效手册",
    publisher: "设计资料库",
    location: "第 3 页",
    handbookExcerpt: "交互全过程保持键盘焦点可见。",
    claim1: "相邻控件变化时保持焦点目标稳定。",
    claim2: "内部手册描述了相同的焦点处理方式。",
    label: "设计参考",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const references: readonly ResearchSource[] = [
  {
    id: "stepper",
    title: "Stepper notes",
    publisher: "Limo UI",
    url: "https://limoui.com/#/components/Stepper",
    excerpt: "Keep the active marker in place while the current step changes.",
  },
  {
    id: "popover",
    title: "Popup motion",
    publisher: "Limo UI",
    url: "https://limoui.com/#/components/Popover",
    excerpt: "Open from the trigger and let the surface grow with its content.",
  },
  {
    id: "tree",
    title: "Focus treatment",
    publisher: "Limo UI",
    url: "https://limoui.com/#/components/TreeView",
    excerpt: "Keep the focused row visible as the list changes.",
  },
]

const handbook: ResearchSource = {
  id: "handbook",
  title: "Motion handbook",
  publisher: "Design library",
  location: "Page 3",
  excerpt: "Keep keyboard focus visible throughout the interaction.",
}

export default function InlineCitationExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  const localizedReferences = references.map((source) => ({
    ...source,
    title:
      source.id === "stepper"
        ? text.stepperTitle
        : source.id === "popover"
          ? text.popoverTitle
          : text.treeTitle,
    excerpt:
      source.id === "stepper"
        ? text.stepperExcerpt
        : source.id === "popover"
          ? text.popoverExcerpt
          : text.treeExcerpt,
  }))
  const localizedHandbook = {
    ...handbook,
    title: text.handbookTitle,
    publisher: text.publisher,
    location: text.location,
    excerpt: text.handbookExcerpt,
  }
  const trigger = useRef<HTMLButtonElement>(null)
  const [previewId, setPreviewId] = useState<string>()
  const preview = [localizedHandbook, ...localizedReferences].find((source) => source.id === previewId)
  const [previewOpen, setPreviewOpen] = useState(false)

  function openPreview(source: ResearchSource, citation: HTMLButtonElement) {
    trigger.current = citation
    setPreviewId(source.id)
    setPreviewOpen(true)
  }

  return (
    <div>
      <p>
        <CitationClaim>
          {text.claim1} <InlineCitation sources={localizedReferences} label={text.label} />
        </CitationClaim>
      </p>
      <p>
        <CitationClaim>
          {text.claim2} <InlineCitation source={localizedHandbook} onPreview={openPreview} />
        </CitationClaim>
      </p>
      {preview && (
        <SourcePreview
          source={preview}
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          finalFocus={trigger}
        />
      )}
    </div>
  )
}
