import { useState } from "react"
import { useLimoLocale, type LimoLocale, AgentActivityIndicator, Button, Stack } from "@limo-ui/react"

const en = {
  compare: "Comparing references",
  wait: "Waiting for review",
  pause: "Pause",
  resume: "Resume",
  orb: "Thinking orb",
}
const copy = {
  en,
  "zh-CN": {
    compare: "正在比较参考资料",
    wait: "等待审查",
    pause: "暂停",
    resume: "继续",
    orb: "思考光球",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [running, setRunning] = useState(true)
  const [orb, setOrb] = useState(true)
  return (
    <Stack gap={2} align="start">
      <AgentActivityIndicator
        status={running ? "running" : "waiting"}
        label={running ? m.compare : m.wait}
        indicator={orb ? "orb" : "spinner"}
      />
      <Button size="sm" variant="secondary" onClick={() => setRunning((previous) => !previous)}>
        {running ? m.pause : m.resume}
      </Button>
      <Button
        size="sm"
        variant={orb ? "secondary" : "ghost"}
        aria-pressed={orb}
        onClick={() => setOrb((previous) => !previous)}
      >
        {m.orb}
      </Button>
    </Stack>
  )
}
