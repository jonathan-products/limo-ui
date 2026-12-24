import { FilePreview, Select, useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"

const options = [
  { value: "notes", label: "Notes.txt" },
  { value: "lake", label: "Lake.jpg" },
]

const en = {
  empty: "Choose a file to preview.",
  unavailable: "Preview unavailable.",

  file: "File to preview",
  alt: "Blue water framed by rocks",
  notes: "Studio field notes\n\nCapture the still water in the morning.",
}
const messages = {
  en,
  "zh-CN": {
    empty: "选择文件进行预览。",
    unavailable: "无法预览。",

    file: "要预览的文件",
    alt: "岩石环绕的蓝色湖水",
    notes: "工作室现场笔记\n\n在清晨记录平静的湖面。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function FilePreviewExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [file, setFile] = useState("notes")
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <Select aria-label={copy.file} options={options} value={file} onValueChange={setFile} />
      <FilePreview
        emptyMessage={copy.empty}
        unavailableMessage={copy.unavailable}
        file={
          file === "lake"
            ? {
                type: "image",
                name: "Lake.jpg",
                src: "./photos/lake.jpg",
                alt: copy.alt,
              }
            : {
                type: "text",
                name: "Notes.txt",
                text: copy.notes,
              }
        }
      />
    </div>
  )
}
