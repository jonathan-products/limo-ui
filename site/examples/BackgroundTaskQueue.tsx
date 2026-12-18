import { useState } from "react"
import { BackgroundTaskQueue, type BackgroundTask } from "@limo-ui/react"

export default function Example() {
  const [tasks, setTasks] = useState<BackgroundTask[]>([
    { id: "index", title: "Index notes", status: "running", progress: 62 },
    { id: "export", title: "Export draft", status: "failed", details: "The sample connection timed out." },
  ])
  return (
    <BackgroundTaskQueue
      tasks={tasks}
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
  )
}
