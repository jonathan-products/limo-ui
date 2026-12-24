import { useLimoLocale, type LimoLocale, UploadQueue, type UploadItem } from "@limo-ui/react"
import { useEffect, useState } from "react"

const initial: UploadItem[] = [
  { id: "brief", name: "Brief.md", status: "complete" },
  { id: "layout", name: "Layout.png", status: "uploading", progress: 28 },
  { id: "draft", name: "Draft.pdf", status: "failed", error: "Connection interrupted." },
]

const en = {
  "Connection interrupted.": "Connection interrupted.",
  "Workspace uploads": "Workspace uploads",
  "No files in the queue.": "No files in the queue.",
}
const copy = {
  en,
  "zh-CN": {
    "Connection interrupted.": "连接中断。",
    "Workspace uploads": "工作区上传",
    "No files in the queue.": "队列中没有文件。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function UploadQueueExample() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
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
      label={t("Workspace uploads")}
      uploads={uploads.map((item) => ({
        ...item,
        error: item.error === "Connection interrupted." ? t("Connection interrupted.") : item.error,
      }))}
      emptyMessage={t("No files in the queue.")}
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
