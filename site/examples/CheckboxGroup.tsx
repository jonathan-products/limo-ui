import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { CheckboxGroup } from "@limo-ui/react"

const options = [
  { value: "email", label: "Email digest" },
  { value: "desktop", label: "Desktop notifications" },
  { value: "sms", label: "SMS alerts", disabled: true },
]

const en = {
  legend: "Delivery channels",
  options: ["Email digest", "Desktop notifications", "SMS alerts"],
  selected: "selected",
}
const messages = {
  en,
  "zh-CN": { legend: "通知渠道", options: ["邮件摘要", "桌面通知", "短信提醒"], selected: "项已选" },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [channels, setChannels] = useState(["email"])
  return (
    <div className="limo-form">
      <CheckboxGroup
        legend={copy.legend}
        name="channel"
        options={options.map((option, index) => ({ ...option, label: copy.options[index] }))}
        value={channels}
        onValueChange={setChannels}
      />
      <div role="status">
        {channels.length} {copy.selected}
      </div>
    </div>
  )
}
