import { useState } from "react"
import { Checkbox, Field, Fieldset, Input, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  allow: "Allow editing",
  contact: "Contact person",
  fullName: "Full name",
}
const messages = {
  en,
  "zh-CN": {
    allow: "允许编辑",
    contact: "联系人",
    fullName: "姓名",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [editing, setEditing] = useState(true)
  return (
    <div className="limo-form">
      <Checkbox label={copy.allow} checked={editing} onCheckedChange={setEditing} />
      <Fieldset legend={copy.contact} disabled={!editing}>
        <Field label={copy.fullName}>
          <Input autoComplete="name" defaultValue="Mila Chen" />
        </Field>
      </Fieldset>
    </div>
  )
}
