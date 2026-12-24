import { useState } from "react"
import { useLimoLocale, type LimoLocale, Stack, Text, Toolbar, ToolbarButton } from "@limo-ui/react"

const colors = ["Natural", "Warm", "Cool"]

const en = {
  Natural: "Natural",
  Warm: "Warm",
  Cool: "Cool",
  "Image treatment": "Image treatment",
  treatment: "treatment",
}
const copy = {
  en,
  "zh-CN": {
    Natural: "自然",
    Warm: "暖色",
    Cool: "冷色",
    "Image treatment": "图片色调",
    treatment: "色调",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [color, setColor] = useState("Natural")
  return (
    <Stack gap={2}>
      <Toolbar aria-label={t("Image treatment")}>
        {colors.map((item) => (
          <ToolbarButton
            key={item}
            size="sm"
            variant={item === color ? "secondary" : "ghost"}
            aria-pressed={item === color}
            onClick={() => setColor(item)}
          >
            {t(item as keyof typeof en)}
          </ToolbarButton>
        ))}
      </Toolbar>
      <Text role="status" size="sm" tone="muted">
        {t(color as keyof typeof en)} {t("treatment")}
      </Text>
    </Stack>
  )
}
