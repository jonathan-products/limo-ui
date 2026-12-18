import { UploadQueue, type UploadItem } from "@limo-ui/react"
import { useEffect, useState } from "react"

const initial: UploadItem[] = [
  { id: "brief", name: "Brief.md", status: "complete" },
  { id: "layout", name: "Layout.png", status: "uploading", progress: 28 },
  { id: "draft", name: "Draft.pdf", status: "failed", error: "Connection interrupted." },
]

export default function UploadQueueExample() {
  const [uploads, setUploads] = useState(initial)
  const uploading = uploads.some((item) => item.status === "uploading")
  useEffect(() => {
    if (!uploading) return
    const interval = window.setInterval(() => {
      setUploads((items) =>
        items.map((item) => {
          if (item.status !== "uploading") return item
          const progress = Math.min(100, (item.progress ?? 0) + 7)
          return { ...item, progress, status: progress === 100 ? "complete" : "uploading" }
        }),
      )
    }, 650)
    return () => window.clearInterval(interval)
  }, [uploading])
  return (
    <UploadQueue
      label="Workspace uploads"
      uploads={uploads}
      onCancel={(id) => setUploads((items) => items.filter((item) => item.id !== id))}
      onRetry={(id) =>
        setUploads((items) =>
          items.map((item) =>
            item.id === id ? { ...item, status: "uploading", progress: 0, error: undefined } : item,
          ),
        )
      }
    />
  )
}
