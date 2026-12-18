import { useState } from "react"
import { OfflineBanner, Switch } from "@limo-ui/react"

export default function Example() {
  const [online, setOnline] = useState(false)
  return (
    <div className="limo-form">
      <Switch label="Demo connection" checked={online} onCheckedChange={setOnline} />
      <OfflineBanner
        online={online}
        onRetry={() => setOnline(true)}
        message="You're offline. Changes are saved on this device."
      />
      {online && <div role="status">Back online.</div>}
    </div>
  )
}
