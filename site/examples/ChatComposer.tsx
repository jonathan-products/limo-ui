import { useState } from "react"
import { ChatComposer, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = { placeholder: "Write a message…", last: "Last message:" }
const messages = { en, "zh-CN": { placeholder: "输入消息…", last: "上一条消息：" } } satisfies Record<
  LimoLocale,
  typeof en
>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [last, setLast] = useState("")
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <ChatComposer onSend={setLast} placeholder={copy.placeholder} />
      {last && (
        <output>
          {copy.last} {last}
        </output>
      )}
    </div>
  )
}
