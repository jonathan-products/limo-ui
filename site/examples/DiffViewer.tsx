import { DiffViewer } from "@limo-ui/react"

const before = "palette: neutral\nspacing: 10\nradius: 8"
const after = "palette: neutral\nspacing: 12\nradius: 8\ntheme: soft"

export default function DiffViewerExample() {
  return <DiffViewer label="Theme configuration changes" before={before} after={after} />
}
