import { useLimoLocale, type LimoLocale } from "@limo-ui/react"
import { CreditCard, Wallet } from "lucide-react"
import { useState } from "react"
import { PaymentMethodPicker } from "@limo-ui/react"

const en = {
  "Expires Apr 2029": "Expires Apr 2029",
  "Bank account": "Bank account",
  "Saved payment methods": "Saved payment methods",
}
const copy = {
  en,
  "zh-CN": {
    "Expires Apr 2029": "2029 年 4 月到期",
    "Bank account": "银行账户",
    "Saved payment methods": "已保存的付款方式",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const t = (key: keyof typeof en) => copy[locale][key]
  const methods = [
    {
      id: "visa",
      label: "Visa",
      lastFour: "7021",
      detail: t("Expires Apr 2029"),
      icon: <CreditCard size={16} />,
    },
    { id: "account", label: t("Bank account"), lastFour: "0930", icon: <Wallet size={16} /> },
  ]
  const [method, setMethod] = useState<string | null>("visa")
  return (
    <PaymentMethodPicker
      label={t("Saved payment methods")}
      methods={methods}
      value={method}
      onValueChange={setMethod}
    />
  )
}
