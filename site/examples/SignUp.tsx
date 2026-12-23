import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SignUp } from "@limo-ui/react"

const en = {
  "I agree to the sample workspace terms.": "I agree to the sample workspace terms.",
  "Could not create the account. Try again.": "Could not create the account. Try again.",
}
const copy = {
  en,
  "zh-CN": {
    "I agree to the sample workspace terms.": "我同意示例工作区条款。",
    "Could not create the account. Try again.": "无法创建账户，请重试。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <SignUp
      terms={t("I agree to the sample workspace terms.")}
      failureMessage={t("Could not create the account. Try again.")}
      onSubmit={() => true}
    />
  )
}
