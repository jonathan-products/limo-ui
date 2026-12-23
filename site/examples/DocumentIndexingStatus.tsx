import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { DocumentIndexingStatus } from "@limo-ui/react"
import { useEffect, useState } from "react"

const en = {
  error: "Indexing paused when the connection dropped.",
}
const copy = {
  en,
  "zh-CN": {
    error: "连接中断时，索引暂停。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function DocumentIndexingStatusExample() {
  const { locale } = useLimoLocale()
  const text = copy[locale]
  const [progress, setProgress] = useState<number>()
  useEffect(() => {
    if (progress === undefined || progress === 100) return
    const timer = setTimeout(() => setProgress(Math.min(100, progress + 25)), 450)
    return () => clearTimeout(timer)
  }, [progress])
  return (
    <DocumentIndexingStatus
      title="Design decisions.pdf"
      status={progress === undefined ? "failed" : progress === 100 ? "indexed" : "indexing"}
      error={text.error}
      progress={progress}
      onRetry={() => setProgress(0)}
    />
  )
}
