import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, LivePresence, Stack } from "@limo-ui/react"

const en = {
  you: "You",
  away: "Away",
  online: "Online",
  offline: "Offline",
  label: "Live presence",
  empty: "Nobody is here",
}
const copy = {
  en,
  "zh-CN": {
    you: "你",
    away: "离开",
    online: "在线",
    offline: "离线",
    label: "在线状态",
    empty: "当前无人在线",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [away, setAway] = useState(false)
  return (
    <Stack align="start" style={{ width: "100%" }}>
      <LivePresence
        label={m.label}
        statusLabels={{ online: m.online, away: m.away, offline: m.offline }}
        emptyLabel={m.empty}
        people={[
          { id: "you", name: m.you, status: away ? "away" : "online" },
          { id: "avery", name: "Avery Chen", status: "online" },
          { id: "mira", name: "Mira Patel", status: "offline" },
        ]}
      />
      <Button size="sm" variant="secondary" aria-pressed={away} onClick={() => setAway((value) => !value)}>
        {m.away}
      </Button>
    </Stack>
  )
}
