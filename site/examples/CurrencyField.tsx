import { useState } from "react"
import { CurrencyField, Field, Select, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const formats = {
  USD: { label: "US Dollar", locale: "en-US" },
  EUR: { label: "Euro", locale: "de-DE" },
  JPY: { label: "Japanese Yen", locale: "ja-JP" },
}

const en = {
  usd: "US Dollar",
  eur: "Euro",
  jpy: "Japanese Yen",
  currency: "Display currency",
  amount: "Amount",
  decrease: "Decrease value",
  increase: "Increase value",
}
const messages = {
  en,
  "zh-CN": {
    usd: "美元",
    eur: "欧元",
    jpy: "日元",
    currency: "显示币种",
    amount: "金额",
    decrease: "减少数值",
    increase: "增加数值",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const options = [
    { value: "USD", label: copy.usd },
    { value: "EUR", label: copy.eur },
    { value: "JPY", label: copy.jpy },
  ]
  const [currency, setCurrency] = useState<keyof typeof formats>("USD")
  const [amount, setAmount] = useState<number | null>(1280.5)
  return (
    <div className="limo-form">
      <Field label={copy.currency}>
        <Select
          options={options}
          value={currency}
          onValueChange={(option) => {
            if (option === "USD" || option === "EUR" || option === "JPY") setCurrency(option)
          }}
        />
      </Field>
      <Field label={copy.amount}>
        <CurrencyField
          key={currency}
          currency={currency}
          decrementLabel={copy.decrease}
          incrementLabel={copy.increase}
          locale={formats[currency].locale}
          value={amount}
          onValueChange={setAmount}
        />
      </Field>
    </div>
  )
}
