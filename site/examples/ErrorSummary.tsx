import { useId, useState } from "react"
import { Button, ErrorSummary, Field, Form, Input, useLimoLocale, type LimoLocale } from "@limo-ui/react"
const en = {
  heading: "Check the following fields",

  invalid: "Enter a label with at least three characters.",
  label: "Address label",
  example: "e.g. Studio",
  save: "Save label",
  saved: "Label saved.",
}
const messages = {
  en,
  "zh-CN": {
    heading: "请检查以下字段",

    invalid: "请输入至少三个字符的标签。",
    label: "地址标签",
    example: "例如：工作室",
    save: "保存标签",
    saved: "标签已保存。",
  },
} satisfies Record<LimoLocale, typeof en>
export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const id = useId()
  const [invalid, setInvalid] = useState(false)
  const [saved, setSaved] = useState(false)
  const issues = invalid ? [{ fieldId: id, message: copy.invalid }] : []
  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault()
        const label = String(new FormData(event.currentTarget).get("label") ?? "").trim()
        setInvalid(label.length < 3)
        setSaved(label.length >= 3)
      }}
    >
      <ErrorSummary issues={issues} heading={copy.heading} focusOnShow />
      <Field label={copy.label} error={issues[0]?.message}>
        <Input
          name="label"
          id={id}
          placeholder={copy.example}
          onValueChange={(label) => {
            setSaved(false)
            if (label.trim().length >= 3) setInvalid(false)
          }}
        />
      </Field>
      <Button type="submit">{copy.save}</Button>
      {saved && <div role="status">{copy.saved}</div>}
    </Form>
  )
}
