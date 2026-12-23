import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Progress, Button } from "@limo-ui/react"

const en = { "Importing · ": "Importing · ", Reset: "Reset", Advance: "Advance" }
const copy = {
  en,
  "zh-CN": { "Importing · ": "正在导入 · ", Reset: "重置", Advance: "推进" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [value, setValue] = useState(60)
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Progress label={t("Importing · ") + value + "%"} value={value} />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setValue(value === 100 ? 0 : Math.min(100, value + 20))}
      >
        {value === 100 ? t("Reset") : t("Advance")}
      </Button>
    </div>
  )
}
