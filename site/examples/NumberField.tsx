import { useLimoLocale, type LimoLocale, Field, NumberField } from "@limo-ui/react"

const en = {
  label: "Workshop seats",
  description: "Reserve up to twelve seats.",
  decrement: "Decrease value",
  increment: "Increase value",
}
const copy = {
  en,
  "zh-CN": {
    label: "工作坊名额",
    description: "最多预留 12 个名额。",
    decrement: "减少数值",
    increment: "增加数值",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  return (
    <Field label={m.label} description={m.description}>
      <NumberField
        name="seats"
        decrementLabel={m.decrement}
        incrementLabel={m.increment}
        defaultValue={2}
        min={1}
        max={12}
      />
    </Field>
  )
}
