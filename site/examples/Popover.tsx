import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Popover, Button, Checkbox } from "@limo-ui/react"

const en = {
  "Export options": "Export options",
  "Include metadata": "Include metadata",
}
const copy = {
  en,
  "zh-CN": {
    "Export options": "导出选项",
    "Include metadata": "包含元数据",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [checked, setChecked] = useState(true)
  return (
    <Popover
      title={t("Export options")}
      trigger={<Button variant="secondary">{t("Export options")}</Button>}
    >
      <Checkbox label={t("Include metadata")} checked={checked} onCheckedChange={setChecked} />
    </Popover>
  )
}
