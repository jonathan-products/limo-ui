import { useState } from "react"
import { HoldToConfirm, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  cancel: "Cancel",
  release: "Release to confirm",
  instructions: "Hold until ready, then release. Use Enter or Space for a confirmation dialog.",

  title: "Remove the sample draft?",
  description: "The sample draft will be removed from this preview.",
  confirm: "Remove draft",
  hold: "Hold to remove",
  sample: "Sample draft: Meeting notes",
  removed: "Drafts removed:",
}
const messages = {
  en,
  "zh-CN": {
    cancel: "取消",
    release: "松开以确认",
    instructions: "长按直至准备就绪，然后松开。按 Enter 或空格打开确认对话框。",

    title: "移除示例草稿？",
    description: "示例草稿将从此预览中移除。",
    confirm: "移除草稿",
    hold: "长按移除",
    sample: "示例草稿：会议纪要",
    removed: "已移除草稿：",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [count, setCount] = useState(0)

  return (
    <div className="limo-field">
      <div>
        <HoldToConfirm
          confirmTitle={copy.title}
          confirmDescription={copy.description}
          confirmLabel={copy.confirm}
          cancelLabel={copy.cancel}
          releaseLabel={copy.release}
          instructions={copy.instructions}
          onConfirm={() => setCount((previous) => previous + 1)}
        >
          {copy.hold}
        </HoldToConfirm>
      </div>
      <p className="limo-field-hint" role="status">
        {count > 0 ? `${copy.removed} ${count}.` : copy.sample}
      </p>
    </div>
  )
}
