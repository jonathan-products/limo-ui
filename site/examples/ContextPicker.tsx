import { useState } from "react"
import { useLimoLocale, type LimoLocale, ContextPicker } from "@limo-ui/react"

const en = {
  notes: "Meeting notes",
  documents: "3 documents",
  brief: "Project brief",
  today: "Updated today",
  archive: "Support archive",
  access: "Access required",
}
const copy = {
  en,
  "zh-CN": {
    notes: "会议笔记",
    documents: "3 份文档",
    brief: "项目简报",
    today: "今日更新",
    archive: "支持档案",
    access: "需要访问权限",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const options = [
    { id: "notes", label: m.notes, detail: m.documents },
    { id: "brief", label: m.brief, detail: m.today },
    { id: "support", label: m.archive, detail: m.access, disabled: true },
  ]
  const [value, setValue] = useState(["brief"])
  return <ContextPicker options={options} value={value} onValueChange={setValue} />
}
