import { DocumentIndexingStatus } from "@limo-ui/react"
import { useEffect, useState } from "react"

export default function DocumentIndexingStatusExample() {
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
      error="Indexing paused when the connection dropped."
      progress={progress}
      onRetry={() => setProgress(0)}
    />
  )
}
