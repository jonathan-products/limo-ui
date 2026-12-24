import { useState } from "react"
import { useLimoLocale, type LimoLocale, ToolSelector } from "@limo-ui/react"

const tools = [
  { id: "search", label: "Search workspace", detail: "Read-only" },
  { id: "preview", label: "Preview files", detail: "Read-only" },
  { id: "share", label: "Share a file", detail: "Requires approval", disabled: true },
]

const en = {
  "Search workspace": "Search workspace",
  "Preview files": "Preview files",
  "Share a file": "Share a file",
  "Read-only": "Read-only",
  "Requires approval": "Requires approval",
}
const copy = {
  en,
  "zh-CN": {
    "Search workspace": "搜索工作区",
    "Preview files": "预览文件",
    "Share a file": "共享文件",
    "Read-only": "只读",
    "Requires approval": "需要批准",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [value, setValue] = useState(["search"])
  return (
    <ToolSelector
      tools={tools.map((tool) => ({
        ...tool,
        label: t(tool.label as keyof typeof en),
        detail: t(tool.detail as keyof typeof en),
      }))}
      value={value}
      onValueChange={setValue}
    />
  )
}
