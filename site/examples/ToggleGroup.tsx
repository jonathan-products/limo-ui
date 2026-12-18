import { ToggleGroup } from "@limo-ui/react"

const options = [
  { value: "bold", label: "Bold" },
  { value: "italic", label: "Italic" },
  { value: "underline", label: "Underline" },
]

export default function Example() {
  return <ToggleGroup aria-label="Text styles" options={options} defaultValue={["bold"]} multiple />
}
