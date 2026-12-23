import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Button } from "@limo-ui/react"

const en = { "Add item": "Add item", Reset: "Reset", Disabled: "Disabled" }
const copy = {
  en,
  "zh-CN": { "Add item": "添加项目", Reset: "重置", Disabled: "已禁用" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [count, setCount] = useState(0)
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Button onClick={() => setCount((c) => c + 1)}>
        {t("Add item")}
        {count ? " (" + count + ")" : ""}
      </Button>
      <Button variant="secondary" onClick={() => setCount(0)}>
        {t("Reset")}
      </Button>
      <Button variant="ghost" disabled>
        {t("Disabled")}
      </Button>
    </div>
  )
}
