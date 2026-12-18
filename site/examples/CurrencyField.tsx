import { useState } from "react"
import { CurrencyField, Field, Select } from "@limo-ui/react"

const formats = {
  USD: { label: "US Dollar", locale: "en-US" },
  EUR: { label: "Euro", locale: "de-DE" },
  JPY: { label: "Japanese Yen", locale: "ja-JP" },
}

const options = Object.entries(formats).map(([value, { label }]) => ({ value, label }))

export default function Example() {
  const [currency, setCurrency] = useState<keyof typeof formats>("USD")
  const [amount, setAmount] = useState<number | null>(1280.5)
  return (
    <div className="limo-form">
      <Field label="Display currency">
        <Select
          options={options}
          value={currency}
          onValueChange={(option) => {
            if (option === "USD" || option === "EUR" || option === "JPY") setCurrency(option)
          }}
        />
      </Field>
      <Field label="Amount">
        <CurrencyField
          key={currency}
          currency={currency}
          locale={formats[currency].locale}
          value={amount}
          onValueChange={setAmount}
        />
      </Field>
    </div>
  )
}
