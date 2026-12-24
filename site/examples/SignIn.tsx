import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { SignIn } from "@limo-ui/react"

const en = {
  "Could not sign in. Check the details and try again.":
    "Could not sign in. Check the details and try again.",
}
const copy = {
  en,
  "zh-CN": {
    "Could not sign in. Check the details and try again.": "无法登录。请核对信息后重试。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  return (
    <SignIn
      failureMessage={t("Could not sign in. Check the details and try again.")}
      defaultEmail="mila@example.com"
      onSubmit={({ password }) => password === "studio-demo"}
    />
  )
}
