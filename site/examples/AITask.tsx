import { useEffect, useState } from "react"
import { useLimoLocale, type LimoLocale, AITask } from "@limo-ui/react"

const en = {
  title: "Market research",
  brief: ["Read project brief", "Read the outline and notes."],
  research: ["Research competitors", "Compare feature lists and pricing."],
  analysis: ["Analyze findings", "Look for overlapping themes."],
  draft: ["Draft report", "Prepare a one-page summary."],
}
const copy = {
  en,
  "zh-CN": {
    title: "市场调研",
    brief: ["阅读项目简报", "阅读提纲与笔记。"],
    research: ["调研竞品", "比较功能清单及定价。"],
    analysis: ["分析发现", "寻找共同主题。"],
    draft: ["起草报告", "准备一页摘要。"],
  },
} satisfies Record<
  LimoLocale,
  { title: string } & Record<"brief" | "research" | "analysis" | "draft", string[]>
>
const stepIds = ["brief", "research", "analysis", "draft"] as const
export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const [current, setCurrent] = useState(2)
  const [running, setRunning] = useState(false)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (!running || paused || current === stepIds.length) return
    const id = setTimeout(() => setCurrent((n) => n + 1), 1700)
    return () => clearTimeout(id)
  }, [current, paused, running])
  return (
    <AITask
      title={messages.title}
      paused={paused}
      steps={stepIds.map((id, index) => ({
        id: en[id][0],
        label: messages[id][0],
        details: messages[id][1],
        status: index < current ? "complete" : index === current ? "running" : "pending",
      }))}
      onPause={() => setPaused(true)}
      onResume={() => {
        setRunning(true)
        setPaused(false)
      }}
      onRetry={() => {
        setCurrent(0)
        setRunning(true)
      }}
    />
  )
}
