import { useLimoLocale, type LimoLocale, UndoableAction } from "@limo-ui/react"

const en = {
  "Archive draft": "Archive draft",
  "Draft archived.": "Draft archived.",
  Undo: "Undo",
}
const copy = {
  en,
  "zh-CN": {
    "Archive draft": "归档草稿",
    "Draft archived.": "草稿已归档。",
    Undo: "撤销",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  return (
    <UndoableAction
      label={t("Archive draft")}
      appliedMessage={t("Draft archived.")}
      undoLabel={t("Undo")}
      onApply={() => undefined}
      onUndo={() => undefined}
    />
  )
}
