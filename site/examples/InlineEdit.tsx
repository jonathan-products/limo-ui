import { useState } from "react"
import { InlineEdit, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const messages = {
  en: { label: "Project name", initialName: "Studio notebook", validation: "Use 36 characters or fewer." },
  "zh-CN": {
    label: "项目名称",
    initialName: "Studio 笔记本",
    validation: "请输入不超过 36 个字符的名称。",
  },
} satisfies Record<LimoLocale, { label: string; initialName: string; validation: string }>

export default function InlineEditExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  // Until a name is saved, switching languages updates an untouched field and preserves typed drafts.
  const [name, setName] = useState<string>()
  return (
    <InlineEdit
      label={copy.label}
      value={name ?? copy.initialName}
      onSave={setName}
      validate={(value) => (value.length > 36 ? copy.validation : undefined)}
    />
  )
}
