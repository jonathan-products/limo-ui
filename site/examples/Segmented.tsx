import { Segmented } from "@limo-ui/react"

const options = [
  { value: "compact", label: "Compact" },
  { value: "automatic", label: "Automatic", disabled: true },
  { value: "comfortable", label: "Comfortable reading" },
  { value: "spacious", label: "Spacious" },
]

export default function Example() {
  return <Segmented aria-label="Reading density" options={options} defaultValue="compact" />
}
