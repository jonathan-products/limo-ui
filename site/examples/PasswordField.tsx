import { useLimoLocale, type LimoLocale, Field, PasswordField } from "@limo-ui/react"

const en = {
  label: "Sample passphrase",
  description: "Toggle the eye to check the text.",
  visibility: "Show password",
}
const copy = {
  en,
  "zh-CN": {
    label: "示例密码短语",
    description: "点击眼睛图标查看文本。",
    visibility: "显示密码",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <Field label={m.label} description={m.description}>
      <PasswordField
        autoComplete="new-password"
        visibilityLabel={m.visibility}
        defaultValue="sample-only"
      />
    </Field>
  )
}
