import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AITask, BorderBeam, Button, ChatComposer } from "@limo-ui/react"

const en = {
  simulate: "Simulate activity",
  prompt: "Ask about the project…",
  title: "Summarize project notes",
  sources: "Read source notes",
  outline: "Draft outline",
  stop: "Stop draft",
  run: "Run draft",
  working: "Working",
  ended: "Activity ended",
  ready: "Ready",
}
const messages = {
  en,
  "zh-CN": {
    simulate: "模拟活动",
    prompt: "询问项目相关问题…",
    title: "总结项目笔记",
    sources: "阅读原始笔记",
    outline: "拟定提纲",
    stop: "停止草稿",
    run: "生成草稿",
    working: "运行中",
    ended: "活动已结束",
    ready: "就绪",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [active, setActive] = useState(false)
  const [faded, setFaded] = useState(false)
  function change(next: boolean) {
    setFaded(false)
    setActive(next)
  }

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", inlineSize: "min(100%, 32rem)" }}>
      <div>
        <Button variant="secondary" size="sm" aria-pressed={active} onClick={() => change(!active)}>
          {copy.simulate}
        </Button>
      </div>
      <BorderBeam active={active} onFadeOutEnd={() => setFaded(true)}>
        <ChatComposer
          loading={active}
          onSend={() => change(true)}
          onStop={() => change(false)}
          placeholder={copy.prompt}
        />
      </BorderBeam>
      <BorderBeam active={active} variant="pulse">
        <AITask
          title={copy.title}
          steps={[
            { id: "sources", label: copy.sources, status: "complete" },
            { id: "outline", label: copy.outline, status: active ? "running" : "pending" },
          ]}
        />
      </BorderBeam>
      <BorderBeam active={active} variant="line" palette="accent">
        <Button size="sm" variant="secondary" onClick={() => change(!active)}>
          {active ? copy.stop : copy.run}
        </Button>
      </BorderBeam>
      <output>{active ? copy.working : faded ? copy.ended : copy.ready}</output>
    </div>
  )
}
