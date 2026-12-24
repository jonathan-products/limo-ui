import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Input } from "@limo-ui/react"

const en = { Email: "Email" }
const copy = { en, "zh-CN": { Email: "电子邮件" } } satisfies Record<
  LimoLocale,
  Record<keyof typeof en, string>
>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return <Input aria-label={t("Email")} type="email" placeholder="you@studio.test" />
}
