import { useState } from "react"
import { useLimoLocale, type LimoLocale, Field, Input, UnsavedChangesPrompt } from "@limo-ui/react"

const en = {
  "Studio notes": "Studio notes",
  "Draft title": "Draft title",
  "Edit the title, then try leaving the demo.": "Edit the title, then try leaving the demo.",
  "Draft closed.": "Draft closed.",
  "Leave page": "Leave page",
}
const copy = {
  en,
  "zh-CN": {
    "Studio notes": "工作室笔记",
    "Draft title": "草稿标题",
    "Edit the title, then try leaving the demo.": "编辑标题，然后尝试离开演示。",
    "Draft closed.": "草稿已关闭。",
    "Leave page": "离开页面",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const saved = t("Studio notes")
  const [edited, setDraft] = useState<string>()
  const draft = edited ?? saved
  const [departed, setDeparted] = useState(false)
  return (
    <div className="limo-form">
      <Field label={t("Draft title")} description={t("Edit the title, then try leaving the demo.")}>
        <Input
          value={draft}
          onValueChange={(value) => {
            setDraft(value === saved ? undefined : value)
            setDeparted(false)
          }}
        />
      </Field>
      <UnsavedChangesPrompt
        dirty={edited !== undefined && draft !== saved}
        leaveLabel={t("Leave page")}
        warnOnUnload={false}
        onLeave={() => {
          setDraft(undefined)
          setDeparted(true)
        }}
      />
      {departed && <div role="status">{t("Draft closed.")}</div>}
    </div>
  )
}
