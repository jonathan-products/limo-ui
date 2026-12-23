import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Badge } from "@limo-ui/react"

const en = { Active: "Active", Pending: "Pending", Blocked: "Blocked" }
const copy = { en, "zh-CN": { Active: "活跃", Pending: "待处理", Blocked: "已阻塞" } } satisfies Record<
  LimoLocale,
  Record<keyof typeof en, string>
>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Badge tone="success">{t("Active")}</Badge>
      <Badge tone="warning">{t("Pending")}</Badge>
      <Badge tone="danger">{t("Blocked")}</Badge>
    </div>
  )
}
