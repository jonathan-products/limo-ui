import { useState } from "react"
import { Button, DateField, useLimoLocale, type LimoLocale } from "@limo-ui/react"

const en = {
  dispatch: "Dispatch date",
  description: "Choose a date in February or March 2028.",
  preview: "Preview date",
  reset: "Reset",
}
const messages = {
  en,
  "zh-CN": {
    dispatch: "发货日期",
    description: "请选择 2028 年 2 月或 3 月的日期。",
    preview: "预览日期",
    reset: "重置",
  },
} satisfies Record<LimoLocale, typeof en>

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [date, setDate] = useState("")

  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-3)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setDate(String(new FormData(event.currentTarget).get("dispatchDate") ?? ""))
      }}
      onReset={() => setDate("")}
    >
      <DateField
        label={copy.dispatch}
        description={copy.description}
        name="dispatchDate"
        defaultValue="2028-02-29"
        min="2028-02-01"
        max="2028-03-31"
        required
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button type="submit">{copy.preview}</Button>
        <Button type="reset" variant="secondary">
          {copy.reset}
        </Button>
      </div>
      {date && (
        <output>
          {copy.dispatch}: {date}
        </output>
      )}
    </form>
  )
}
