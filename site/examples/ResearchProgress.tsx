import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Button, ResearchProgress, type ResearchStep } from "@limo-ui/react"
import { useState } from "react"

const en = {
  label: "Research progress",
  scope: "Define criteria",
  find: "Find component references",
  summary: "Summarize findings",
  detail: "Reviewing public examples",
  replay: "Replay research",
  next: "Finish current step",
  activity: "Running halo",
}
const copy = {
  en,
  "zh-CN": {
    label: "研究进度",
    scope: "制定标准",
    find: "查找组件参考",
    summary: "总结发现",
    detail: "正在审查公开示例",
    replay: "重新研究",
    next: "完成当前步骤",
    activity: "运行光晕",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const initial: ResearchStep[] = [
  { id: "scope", label: "Define criteria", status: "complete" },
  {
    id: "find",
    label: "Find component references",
    status: "running",
    detail: "Reviewing public examples",
  },
  { id: "summary", label: "Summarize findings", status: "queued" },
]

export default function ResearchProgressExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  const [steps, setSteps] = useState(initial)
  const [halo, setHalo] = useState(true)
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <Button
        size="sm"
        variant={halo ? "secondary" : "ghost"}
        aria-pressed={halo}
        onClick={() => setHalo((value) => !value)}
      >
        {text.activity}
      </Button>
      <ResearchProgress
        activity={halo ? "pulse" : false}
        label={text.label}
        steps={steps.map((step) => ({
          ...step,
          label: step.id === "scope" ? text.scope : step.id === "find" ? text.find : text.summary,
          detail: step.detail === undefined ? undefined : text.detail,
        }))}
      />
      <Button
        variant="secondary"
        size="sm"
        onClick={() =>
          setSteps((steps) => {
            const current = steps.findIndex((step) => step.status === "running")
            if (current === -1) return initial
            return steps.map((step, index) =>
              index === current
                ? { ...step, status: "complete", detail: undefined }
                : index === current + 1
                  ? { ...step, status: "running" }
                  : step,
            )
          })
        }
      >
        {steps.every((step) => step.status === "complete") ? text.replay : text.next}
      </Button>
    </div>
  )
}
