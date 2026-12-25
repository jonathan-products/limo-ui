import { useState } from "react"
import {
  useLimoLocale,
  type LimoLocale,
  BackgroundTaskQueue,
  Button,
  type BackgroundTask,
} from "@limo-ui/react"

const en = {
  index: "Index notes",
  export: "Export draft",
  timeout: "The sample connection timed out.",
  activity: "Running halo",
}
const copy = {
  en,
  "zh-CN": {
    index: "索引笔记",
    export: "导出草稿",
    timeout: "示例连接超时。",
    activity: "运行光晕",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [halo, setHalo] = useState(true)
  const [tasks, setTasks] = useState<BackgroundTask[]>([
    { id: "index", title: en.index, status: "running", progress: 62 },
    { id: "export", title: en.export, status: "failed", details: en.timeout },
  ])
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)" }}>
      <Button
        size="sm"
        variant={halo ? "secondary" : "ghost"}
        aria-pressed={halo}
        onClick={() => setHalo((value) => !value)}
      >
        {m.activity}
      </Button>
      <BackgroundTaskQueue
        activity={halo ? "pulse" : false}
        tasks={tasks.map((task) => ({
          ...task,
          title: task.id === "index" ? m.index : m.export,
          details: task.details ? m.timeout : undefined,
        }))}
        onRetry={(id) =>
          setTasks((previous) =>
            previous.map((task) =>
              task.id === id ? { ...task, status: "queued", details: undefined } : task,
            ),
          )
        }
        onCancel={(id) =>
          setTasks((previous) =>
            previous.map((task) => (task.id === id ? { ...task, status: "cancelled" } : task)),
          )
        }
      />
    </div>
  )
}
