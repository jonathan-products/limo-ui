import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SignaturePad } from "@limo-ui/react"

const en = {
  "Signature pad": "Signature pad",
}
const copy = {
  en,
  "zh-CN": {
    "Signature pad": "签名板",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return <SignaturePad label={t("Signature pad")} />
}
