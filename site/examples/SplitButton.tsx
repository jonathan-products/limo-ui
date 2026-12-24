import { useState } from "react"
import { useLimoLocale, type LimoLocale, SplitButton, Stack, Text } from "@limo-ui/react"

const items = [
  { id: "csv", label: "Export CSV" },
  { id: "json", label: "Export JSON" },
]

const en = {
  "Export CSV": "Export CSV",
  "Export JSON": "Export JSON",
  "Export PDF": "Export PDF",
  "Export formats": "Export formats",
  "Format:": "Format:",
}
const copy = {
  en,
  "zh-CN": {
    "Export CSV": "导出 CSV",
    "Export JSON": "导出 JSON",
    "Export PDF": "导出 PDF",
    "Export formats": "导出格式",
    "Format:": "格式：",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [chosen, setChosen] = useState("PDF")
  return (
    <Stack gap={2} align="start">
      <SplitButton
        actionLabel={t("Export PDF")}
        menuLabel={t("Export formats")}
        onAction={() => setChosen("PDF")}
        items={items.map((item) => ({ ...item, label: t(item.label as keyof typeof en) }))}
        onSelect={(id) => setChosen(id.toUpperCase())}
      />
      <Text role="status" size="sm" tone="muted">
        {t("Format:")} {chosen}
      </Text>
    </Stack>
  )
}
