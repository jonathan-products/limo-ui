import { useState } from "react"
import { FlipHorizontal2, Leaf, Snowflake, Sun } from "lucide-react"
import {
  AspectRatio,
  Stack,
  Text,
  Toolbar,
  ToolbarButton,
  useLimoLocale,
  type LimoLocale,
} from "@limo-ui/react"

const tools = [
  { id: "natural", icon: Leaf },
  { id: "warm", icon: Sun },
  { id: "cool", icon: Snowflake },
  { id: "flip", icon: FlipHorizontal2 },
] as const

const filters = {
  natural: "none",
  warm: "sepia(0.45) saturate(1.4)",
  cool: "sepia(0.3) hue-rotate(155deg) saturate(1.35)",
}

const en = {
  title: "Image treatment",
  photo: "Boathouse on a mountain lake",
  natural: "Natural",
  warm: "Warm",
  cool: "Cool",
  flip: "Flip",
  flipLabel: "Flip horizontal",
  flipped: "Flipped",
}
const copy = {
  en,
  "zh-CN": {
    title: "图片色调",
    photo: "山间湖泊上的船屋",
    natural: "自然",
    warm: "暖色",
    cool: "冷色",
    flip: "翻转",
    flipLabel: "水平翻转",
    flipped: "已翻转",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  const [tone, setTone] = useState<keyof typeof filters>("natural")
  const [flipped, setFlipped] = useState(false)
  return (
    <Stack gap={2}>
      <Stack direction="row" align="center" justify="space-between" wrap>
        <Text size="sm" weight="medium">
          lake.jpg
        </Text>
        <Text role="status" size="sm" tone="muted">
          {t[tone]}
          {flipped && ` · ${t.flipped}`}
        </Text>
      </Stack>
      <AspectRatio ratio={16 / 9} style={{ borderRadius: "var(--limo-radius-lg)" }}>
        <img
          src="./photos/lake.jpg"
          alt={t.photo}
          style={{ filter: filters[tone], transform: flipped ? "scaleX(-1)" : undefined }}
        />
      </AspectRatio>
      <Toolbar aria-label={t.title}>
        {tools.map(({ id, icon: Icon }) => (
          <ToolbarButton
            key={id}
            variant="ghost"
            aria-label={id === "flip" ? t.flipLabel : undefined}
            aria-pressed={id === "flip" ? flipped : id === tone}
            onClick={() => (id === "flip" ? setFlipped((value) => !value) : setTone(id))}
            style={{
              flex: "1 0 var(--limo-touch-target)",
              flexDirection: "column",
              gap: "var(--limo-space-1)",
              padding: "var(--limo-space-2) 0",
              fontSize: "max(12px, 0.75rem)",
            }}
          >
            <Icon size={18} aria-hidden />
            {t[id]}
          </ToolbarButton>
        ))}
      </Toolbar>
    </Stack>
  )
}
