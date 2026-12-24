import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Collapsible } from "@limo-ui/react"

const en = { label: "Export details", details: "CSV · comma-separated · UTF-8" }
const messages = { en, "zh-CN": { label: "导出详情", details: "CSV · 逗号分隔 · UTF-8" } } satisfies Record<
  LimoLocale,
  typeof en
>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return <Collapsible label={copy.label}>{copy.details}</Collapsible>
}
