import { useState } from "react"
import { useLimoLocale, type LimoLocale, Button, Field, Form, Input, InputGroup } from "@limo-ui/react"

const en = {
  profile: "Public profile",
  preview: "Preview",
  status: "Public profile for @{handle}",
}
const copy = {
  en,
  "zh-CN": {
    profile: "公开资料",
    preview: "预览",
    status: "@{handle} 的公开资料",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [preview, setPreview] = useState("")
  return (
    <Form onFormSubmit={({ handle }) => setPreview(String(handle))}>
      <Field name="handle" label={m.profile}>
        <InputGroup
          leading={<span aria-hidden="true">@</span>}
          trailing={
            <Button type="submit" variant="secondary">
              {m.preview}
            </Button>
          }
        >
          <Input required placeholder="mila" pattern="[A-Za-z0-9_]+" />
        </InputGroup>
      </Field>
      {preview && <div role="status">{m.status.replace("{handle}", preview)}</div>}
    </Form>
  )
}
