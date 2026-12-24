import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SourceList, SourcePreview, type ResearchSource } from "@limo-ui/react"
import { useRef, useState } from "react"

const en = {
  label: "References",
  motionTitle: "Motion playground",
  motionExcerpt: "Compare three theme presets and their motion.",
  buttonTitle: "Button reference",
  buttonExcerpt: "Test disabled, busy and pressed states.",
}
const copy = {
  en,
  "zh-CN": {
    label: "参考资料",
    motionTitle: "动效试验场",
    motionExcerpt: "比较三种主题预设及其动效。",
    buttonTitle: "按钮参考",
    buttonExcerpt: "测试禁用、忙碌及按下状态。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const sources: ResearchSource[] = [
  {
    id: "motion",
    title: "Motion playground",
    url: "#/",
    publisher: "Limo UI",
    excerpt: "Compare three theme presets and their motion.",
  },
  {
    id: "button",
    title: "Button reference",
    url: "#/components/Button",
    publisher: "Limo UI",
    excerpt: "Test disabled, busy and pressed states.",
  },
]

export default function SourceListExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  const trigger = useRef<HTMLButtonElement>(null)
  const [sourceId, setSourceId] = useState<string>()
  const localized = sources.map((source) => ({
    ...source,
    title: source.id === "motion" ? text.motionTitle : text.buttonTitle,
    excerpt: source.id === "motion" ? text.motionExcerpt : text.buttonExcerpt,
  }))
  const source = localized.find((source) => source.id === sourceId)
  const [open, setOpen] = useState(false)
  return (
    <>
      <SourceList
        label={text.label}
        sources={localized}
        onPreview={(next, button) => {
          trigger.current = button
          setSourceId(next.id)
          setOpen(true)
        }}
      />
      {source && <SourcePreview source={source} finalFocus={trigger} open={open} onOpenChange={setOpen} />}
    </>
  )
}
