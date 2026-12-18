import { FilePreview, Select } from "@limo-ui/react"
import { useState } from "react"

const options = [
  { value: "notes", label: "Notes.txt" },
  { value: "lake", label: "Lake.jpg" },
]

export default function FilePreviewExample() {
  const [file, setFile] = useState("notes")
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-2)" }}>
      <Select aria-label="File to preview" options={options} value={file} onValueChange={setFile} />
      <FilePreview
        file={
          file === "lake"
            ? {
                type: "image",
                name: "Lake.jpg",
                src: "./photos/lake.jpg",
                alt: "Blue water framed by rocks",
              }
            : {
                type: "text",
                name: "Notes.txt",
                text: "Studio field notes\n\nCapture the still water in the morning.",
              }
        }
      />
    </div>
  )
}
