import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { QRCode } from "@limo-ui/react"

const en = {
  "Limo UI playground": "Limo UI playground",
  "QR code unavailable": "QR code unavailable",
}
const copy = {
  en,
  "zh-CN": {
    "Limo UI playground": "Limo UI 试验场",
    "QR code unavailable": "二维码不可用",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <QRCode
      value="https://limoui.com/"
      label={t("Limo UI playground")}
      unavailableLabel={t("QR code unavailable")}
    />
  )
}
