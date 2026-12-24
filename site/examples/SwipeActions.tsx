import { useState } from "react"
import { useLimoLocale, type LimoLocale, SwipeActions } from "@limo-ui/react"

const en = {
  "Design notes": "Design notes",
  Unpin: "Unpin",
  Pin: "Pin",
  Restore: "Restore",
  Archive: "Archive",
  " · Archived": " · Archived",
  " · Pinned": " · Pinned",
  Actions: "Actions",
}
const copy = {
  en,
  "zh-CN": {
    "Design notes": "设计笔记",
    Unpin: "取消置顶",
    Pin: "置顶",
    Restore: "恢复",
    Archive: "归档",
    " · Archived": " · 已归档",
    " · Pinned": " · 已置顶",
    Actions: "操作",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [pinned, setPinned] = useState(false)
  const [archived, setArchived] = useState(false)
  return (
    <SwipeActions
      label={t("Design notes")}
      actionLabel={t("Actions")}
      actions={[
        { id: "pin", label: pinned ? t("Unpin") : t("Pin"), onSelect: () => setPinned(!pinned) },
        {
          id: "archive",
          label: archived ? t("Restore") : t("Archive"),
          onSelect: () => setArchived(!archived),
        },
      ]}
    >
      <strong>{t("Design notes")}</strong>
      {archived ? t(" · Archived") : pinned ? t(" · Pinned") : ""}
    </SwipeActions>
  )
}
