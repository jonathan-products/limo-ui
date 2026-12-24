import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { useState } from "react"
import { Field, Input } from "@limo-ui/react"

const en = {
  Username: "Username",
  "At least three characters.": "At least three characters.",
  "Name is too short.": "Name is too short.",
  "Your name": "Your name",
}
const copy = {
  en,
  "zh-CN": {
    Username: "用户名",
    "At least three characters.": "至少三个字符。",
    "Name is too short.": "名称太短。",
    "Your name": "你的姓名",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const [name, setName] = useState("")
  return (
    <Field
      label={t("Username")}
      description={t("At least three characters.")}
      error={name && name.length < 3 ? t("Name is too short.") : undefined}
    >
      <Input value={name} onValueChange={setName} placeholder={t("Your name")} />
    </Field>
  )
}
