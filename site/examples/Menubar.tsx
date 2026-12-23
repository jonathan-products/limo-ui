import { useState } from "react"
import { useLimoLocale, type LimoLocale, Menubar } from "@limo-ui/react"

const en = {
  open: "Draft open",
  commands: "Document commands",
  file: "File",
  save: "Save draft",
  saved: "Draft saved",
  view: "View",
  reading: "Reading view",
  readingSelected: "Reading view selected",
}
const copy = {
  en,
  "zh-CN": {
    open: "草稿已打开",
    commands: "文档命令",
    file: "文件",
    save: "保存草稿",
    saved: "草稿已保存",
    view: "视图",
    reading: "阅读视图",
    readingSelected: "已选择阅读视图",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [action, setAction] = useState("Draft open")
  return (
    <div>
      <Menubar
        label={m.commands}
        menus={[
          { id: "file", label: m.file, items: [{ id: "Draft saved", label: m.save }] },
          { id: "view", label: m.view, items: [{ id: "Reading view selected", label: m.reading }] },
        ]}
        onSelect={setAction}
      />
      <p role="status">
        {action === "Draft saved"
          ? m.saved
          : action === "Reading view selected"
            ? m.readingSelected
            : m.open}
      </p>
    </div>
  )
}
