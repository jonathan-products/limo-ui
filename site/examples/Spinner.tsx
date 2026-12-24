import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Spinner } from "@limo-ui/react"

const en = { Loading: "Loading" }
const copy = { en, "zh-CN": { Loading: "正在加载" } } satisfies Record<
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
      <Spinner aria-label={t("Loading")} size={14} />
      <Spinner aria-label={t("Loading")} size={22} />
      <Spinner aria-label={t("Loading")} size={32} />
    </div>
  )
}
