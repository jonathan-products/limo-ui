import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useId, useRef, useState } from "react"
import { Field, Input, RepeatingFields } from "@limo-ui/react"

const en = {
  "Project contacts": "Project contacts",
  "Add contact": "Add contact",
  "Remove contact": "Remove contact",
  Contact: "Contact",
}
const copy = {
  en,
  "zh-CN": {
    "Project contacts": "项目联系人",
    "Add contact": "添加联系人",
    "Remove contact": "移除联系人",
    Contact: "联系人",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const prefix = useId()
  const next = useRef(1)
  const [rows, setRows] = useState([{ id: prefix + "-primary", initialAddress: "team@example.com" }])
  return (
    <RepeatingFields
      legend={t("Project contacts")}
      items={rows}
      createItem={() => ({ id: prefix + "-" + next.current++, initialAddress: "" })}
      onItemsChange={setRows}
      minItems={1}
      maxItems={4}
      addLabel={t("Add contact")}
      removeLabel={(_, index) => t("Remove contact") + " " + (index + 1)}
      renderItem={(row, index) => (
        <Field label={t("Contact") + " " + (index + 1)}>
          <Input name="contact" type="email" defaultValue={row.initialAddress} />
        </Field>
      )}
    />
  )
}
