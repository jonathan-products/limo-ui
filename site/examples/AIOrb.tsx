import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AIOrb, Button } from "@limo-ui/react"

const en = { pause: "Pause", animate: "Animate" }
const messages = { en, "zh-CN": { pause: "暂停", animate: "播放动画" } } satisfies Record<
  LimoLocale,
  typeof en
>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [active, setActive] = useState(false)
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <AIOrb active={active} size={76} />
      <Button variant="secondary" size="sm" onClick={() => setActive(!active)}>
        {active ? copy.pause : copy.animate}
      </Button>
    </div>
  )
}
