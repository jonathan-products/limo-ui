import { FileBrowser, useLimoLocale, type LimoLocale, type FileEntryItem } from "@limo-ui/react"
import { useState } from "react"
const en = {
  file: "File",
  folder: "Folder",
  empty: "This folder is empty.",
  workspace: "Workspace",
  documents: "Documents",
  count: "2 files",
  opened: "Opened",
}
const messages = {
  en,
  "zh-CN": {
    file: "文件",
    folder: "文件夹",
    empty: "此文件夹为空。",
    workspace: "工作区",
    documents: "文档",
    count: "2 个文件",
    opened: "已打开",
  },
} satisfies Record<LimoLocale, typeof en>
export default function FileBrowserExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [current, setCurrent] = useState("")
  const items: FileEntryItem[] = [
    {
      id: "documents",
      name: copy.documents,
      kind: "folder",
      detail: copy.count,
      children: [
        { id: "notes", name: "Notes.txt", kind: "file", detail: "4 KB" },
        { id: "plan", name: "Plan.md", kind: "file", detail: "2 KB" },
      ],
    },
    { id: "readme", name: "Readme.txt", kind: "file", detail: "1 KB" },
  ]
  return (
    <>
      <FileBrowser
        label={copy.workspace}
        typeLabels={{ file: copy.file, folder: copy.folder }}
        emptyMessage={copy.empty}
        items={items}
        onFileOpen={(file) => setCurrent(file.name)}
      />
      {current && (
        <div role="status">
          {copy.opened} {current}
        </div>
      )}
    </>
  )
}
