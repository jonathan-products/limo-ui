import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { Field, PhoneField } from "@limo-ui/react"

const en = {
  "Callback number": "Callback number",
  "Include the country code and any extension.": "Include the country code and any extension.",
  "Enter at least seven digits.": "Enter at least seven digits.",
}
const copy = {
  en,
  "zh-CN": {
    "Callback number": "回拨号码",
    "Include the country code and any extension.": "请输入国家或地区代码以及分机号。",
    "Enter at least seven digits.": "请输入至少七位数字。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <Field
      label={t("Callback number")}
      description={t("Include the country code and any extension.")}
      validationMode="onBlur"
      validate={(value) => {
        const phone = String(value ?? "").trim()
        return phone && phone.replace(/\D/g, "").length < 7 ? t("Enter at least seven digits.") : null
      }}
    >
      <PhoneField name="phone" placeholder="+1 202 555 0148" />
    </Field>
  )
}
