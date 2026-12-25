import { useState } from "react"
import { Button, ChatComposer, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  placeholder: "Write a message…",
  last: "Last message:",
  stream: "Simulate streaming",
  stop: "Stop streaming",
  beam: "Loading beam",
}
const messages = {
  en,
  "zh-CN": {
    placeholder: "输入消息…",
    last: "上一条消息：",
    stream: "模拟流式回复",
    stop: "停止流式回复",
    beam: "加载光束",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [last, setLast] = useState("")
  const [loading, setLoading] = useState(false)
  const [beam, setBeam] = useState(true)
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button
          size="sm"
          variant={beam ? "secondary" : "ghost"}
          aria-pressed={beam}
          onClick={() => setBeam((value) => !value)}
        >
          {copy.beam}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          aria-pressed={loading}
          onClick={() => setLoading((value) => !value)}
        >
          {loading ? copy.stop : copy.stream}
        </Button>
      </div>
      <ChatComposer
        onSend={setLast}
        placeholder={copy.placeholder}
        loading={loading}
        onStop={() => setLoading(false)}
        activity={beam ? "beam" : false}
      />
      {last && (
        <output>
          {copy.last} {last}
        </output>
      )}
    </div>
  )
}
