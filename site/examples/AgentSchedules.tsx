import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { AgentSchedules } from "@limo-ui/react"

const en = {
  digest: "Weekly digest",
  digestTime: "Monday · 09:00 UTC",
  qa: "Quality check",
  qaTime: "Friday · 16:30 UTC",
}
const messages = {
  en,
  "zh-CN": {
    digest: "每周摘要",
    digestTime: "周一 · 09:00 UTC",
    qa: "质量检查",
    qaTime: "周五 · 16:30 UTC",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [schedules, setSchedules] = useState([
    { id: "digest", label: "Weekly digest", timing: "Monday · 09:00 UTC", enabled: true },
    { id: "qa", label: "Quality check", timing: "Friday · 16:30 UTC", enabled: false },
  ])
  return (
    <AgentSchedules
      schedules={schedules.map((row) => ({
        ...row,
        label: row.id === "digest" ? copy.digest : copy.qa,
        timing: row.id === "digest" ? copy.digestTime : copy.qaTime,
      }))}
      onEnabledChange={(id, enabled) =>
        setSchedules((rows) => rows.map((row) => (row.id === id ? { ...row, enabled } : row)))
      }
    />
  )
}
