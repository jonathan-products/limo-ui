import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Plus } from "lucide-react"
import { useId, useRef, useState } from "react"
import { Field, Input, RepeatingFields } from "@limo-ui/react"

const en = {
  "Project contacts": "Project contacts",
  "Add contact": "Add contact",
  "Remove contact": "Remove contact",
  Contact: "Contact",
  move: "Reorder contact",
  hint: "Alerts go to the first contact, then to each backup in order.",
  example: "backup@example.com",
}
const copy = {
  en,
  "zh-CN": {
    "Project contacts": "项目联系人",
    "Add contact": "添加联系人",
    "Remove contact": "移除联系人",
    Contact: "联系人",
    move: "调整联系人顺序",
    hint: "先通知首位联系人，再依次通知备选联系人。",
    example: "backup@example.com",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const prefix = useId()
  const next = useRef(1)
  const [rows, setRows] = useState([{ id: prefix + "-primary", initialAddress: "team@example.com" }])
  return (
    <div style={{ display: "grid", gap: 10, minWidth: 0, textAlign: "start" }}>
      <span style={{ font: "400 13px/1.5 var(--limo-font)", color: "var(--limo-muted)" }}>{t("hint")}</span>
      <RepeatingFields
        reorderable
        reorderLabel={(_, index) => t("move") + " " + (index + 1)}
        legend={t("Project contacts")}
        items={rows}
        createItem={() => ({ id: prefix + "-" + next.current++, initialAddress: "" })}
        onItemsChange={setRows}
        minItems={1}
        maxItems={4}
        addLabel={
          <>
            <Plus size={14} aria-hidden />
            {t("Add contact")}
          </>
        }
        removeLabel={(_, index) => t("Remove contact") + " " + (index + 1)}
        renderItem={(row, index) => (
          <Field label={t("Contact") + " " + (index + 1)}>
            <Input
              name="contact"
              type="email"
              dir="ltr"
              placeholder={t("example")}
              defaultValue={row.initialAddress}
            />
          </Field>
        )}
      />
    </div>
  )
}
