import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Rating } from "@limo-ui/react"

const en = {
  "How helpful was this?": "How helpful was this?",
}
const copy = {
  en,
  "zh-CN": {
    "How helpful was this?": "这有多大帮助？",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function RatingExample() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <Rating
      label={t("How helpful was this?")}
      defaultValue={3}
      formatOption={(value, max) =>
        locale === "zh-CN" ? max + " 分制，" + value + " 分" : value + " of " + max
      }
    />
  )
}
