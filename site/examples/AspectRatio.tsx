import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { AspectRatio } from "@limo-ui/react"

const en = { alt: "Mountain lake surrounded by trees" }
const messages = { en, "zh-CN": { alt: "树木环绕的高山湖泊" } } satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <AspectRatio ratio={16 / 9} style={{ maxWidth: "24rem", borderRadius: "var(--limo-radius-lg)" }}>
      <img src="./photos/lake.jpg" alt={copy.alt} />
    </AspectRatio>
  )
}
