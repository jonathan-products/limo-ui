import { MultiSelect } from "@limo-ui/react"

const options = [
  { value: "design", label: "Design" },
  { value: "accessibility", label: "Accessibility" },
  { value: "motion", label: "Motion" },
  { value: "performance", label: "Performance" },
  { value: "testing", label: "Testing" },
]

export default function MultiSelectExample() {
  return (
    <MultiSelect label="Topics" options={options} defaultValue={["motion"]} placeholder="Find a topic" />
  )
}
