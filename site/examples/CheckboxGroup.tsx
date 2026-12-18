import { useState } from "react"
import { CheckboxGroup } from "@limo-ui/react"

const options = [
  { value: "email", label: "Email digest" },
  { value: "desktop", label: "Desktop notifications" },
  { value: "sms", label: "SMS alerts", disabled: true },
]

export default function Example() {
  const [channels, setChannels] = useState(["email"])
  return (
    <div className="limo-form">
      <CheckboxGroup
        legend="Delivery channels"
        name="channel"
        options={options}
        value={channels}
        onValueChange={setChannels}
      />
      <div role="status">{channels.length} selected</div>
    </div>
  )
}
