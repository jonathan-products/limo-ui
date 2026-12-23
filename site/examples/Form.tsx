import { useState } from "react"
import { Button, Field, Form, Input, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  workspace: "Workspace name",
  description: "Use at least three characters.",
  placeholder: "e.g. Paper Studio",
  save: "Save workspace",
  saved: "Saved",
  locally: "locally.",
}
const messages = {
  en,
  "zh-CN": {
    workspace: "工作区名称",
    description: "至少输入三个字符。",
    placeholder: "例如：纸间工作室",
    save: "保存工作区",
    saved: "已保存",
    locally: "到本地。",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [submitted, setSubmitted] = useState("")
  return (
    <Form onFormSubmit={({ workspace }) => setSubmitted(String(workspace))}>
      <Field name="workspace" label={copy.workspace} description={copy.description}>
        <Input required minLength={3} placeholder={copy.placeholder} />
      </Field>
      <Button type="submit">{copy.save}</Button>
      {submitted && (
        <div role="status">
          {copy.saved} {submitted} {copy.locally}
        </div>
      )}
    </Form>
  )
}
