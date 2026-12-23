import { useState } from "react"
import { Dialog, Button, Input, Field, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const messages = {
  en: { title: "Edit profile", displayName: "Display name", save: "Save changes" },
  "zh-CN": { title: "编辑个人资料", displayName: "显示名称", save: "保存更改" },
} satisfies Record<LimoLocale, { title: string; displayName: string; save: string }>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [name, setName] = useState<string>()
  const [open, setOpen] = useState(false)
  return (
    <Dialog
      title={copy.title}
      trigger={<Button variant="secondary">{name ?? copy.title}</Button>}
      open={open}
      onOpenChange={setOpen}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const next = String(new FormData(e.currentTarget).get("name")).trim()
          if (next) {
            setName(next)
            setOpen(false)
          }
        }}
      >
        <Field label={copy.displayName}>
          <Input name="name" defaultValue={name ?? copy.title} maxLength={40} required />
        </Field>
        <Button type="submit" style={{ marginTop: 16 }}>
          {copy.save}
        </Button>
      </form>
    </Dialog>
  )
}
