import { FileBrowser, type FileEntryItem } from "@limo-ui/react"
import { useState } from "react"

const items: FileEntryItem[] = [
  {
    id: "documents",
    name: "Documents",
    kind: "folder",
    detail: "2 files",
    children: [
      { id: "notes", name: "Notes.txt", kind: "file", detail: "4 KB" },
      { id: "plan", name: "Plan.md", kind: "file", detail: "2 KB" },
    ],
  },
  { id: "readme", name: "Readme.txt", kind: "file", detail: "1 KB" },
]

export default function FileBrowserExample() {
  const [current, setCurrent] = useState("")
  return (
    <>
      <FileBrowser label="Workspace" items={items} onFileOpen={(file) => setCurrent(file.name)} />
      {current && <div role="status">Opened {current}</div>}
    </>
  )
}
