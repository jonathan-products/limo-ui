import { ArtifactVersionHistory, type ArtifactVersion } from "@limo-ui/react"
import { useState } from "react"

const versions: ArtifactVersion[] = [
  {
    id: "v3",
    title: "Version 3",
    timestamp: "11:32",
    body: "Updated the summary with the keyboard testing results.",
  },
  {
    id: "v2",
    title: "Version 2",
    timestamp: "10:15",
    body: "Added reduced-motion and narrow viewport testing.",
  },
  { id: "v1", title: "Version 1", timestamp: "09:20", body: "Initial outline of the design review." },
]

export default function ArtifactVersionHistoryExample() {
  const [current, setCurrent] = useState("v3")
  return (
    <ArtifactVersionHistory
      label="Review brief history"
      versions={versions}
      currentId={current}
      onRestore={setCurrent}
    />
  )
}
