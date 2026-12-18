import { Accordion } from "@limo-ui/react"

export default function Example() {
  return (
    <Accordion
      items={[
        {
          value: "license",
          label: "Can I use this commercially?",
          content: "Yes. The component code is MIT licensed.",
        },
        {
          value: "tokens",
          label: "Can I change the colors?",
          content: "Override the Limo CSS variables to match your palette.",
        },
      ]}
    />
  )
}
