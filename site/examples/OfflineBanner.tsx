import { useState } from "react"
import { useLimoLocale, type LimoLocale, OfflineBanner, Switch } from "@limo-ui/react"

const en = {
  connection: "Demo connection",
  offline: "You're offline. Changes are saved on this device.",
  online: "Back online.",
}
const copy = {
  en,
  "zh-CN": {
    connection: "演示连接",
    offline: "你当前处于离线状态。变更已保存在本设备。",
    online: "已重新联网。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [online, setOnline] = useState(false)
  return (
    <div className="limo-form">
      <Switch label={m.connection} checked={online} onCheckedChange={setOnline} />
      <OfflineBanner online={online} onRetry={() => setOnline(true)} message={m.offline} />
      {online && <div role="status">{m.online}</div>}
    </div>
  )
}
