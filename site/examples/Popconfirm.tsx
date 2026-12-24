import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Button, Popconfirm } from "@limo-ui/react"

const en = {
  "Remove sample": "Remove sample",
  "Remove the sample draft?": "Remove the sample draft?",
  "The draft will be removed from this preview.": "The draft will be removed from this preview.",
  "Remove draft": "Remove draft",
  Cancel: "Cancel",
  "Drafts removed:": "Drafts removed:",
  "Sample draft: Meeting notes": "Sample draft: Meeting notes",
}
const copy = {
  en,
  "zh-CN": {
    "Remove sample": "移除示例",
    "Remove the sample draft?": "移除示例草稿？",
    "The draft will be removed from this preview.": "草稿将从此预览中移除。",
    "Remove draft": "移除草稿",
    Cancel: "取消",
    "Drafts removed:": "已移除草稿：",
    "Sample draft: Meeting notes": "示例草稿：会议记录",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [removed, setRemoved] = useState(0)
  return (
    <div className="limo-field">
      <div>
        <Popconfirm
          trigger={<Button variant="secondary">{t("Remove sample")}</Button>}
          title={t("Remove the sample draft?")}
          description={t("The draft will be removed from this preview.")}
          confirmLabel={t("Remove draft")}
          confirmVariant="danger"
          cancelLabel={t("Cancel")}
          onConfirm={() => setRemoved((previous) => previous + 1)}
        />
      </div>
      <p className="limo-field-hint" role="status">
        {removed > 0
          ? t("Drafts removed:") + " " + removed + (locale === "zh-CN" ? "。" : ".")
          : t("Sample draft: Meeting notes")}
      </p>
    </div>
  )
}
