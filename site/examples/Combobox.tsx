import { Combobox } from "@limo-ui/react"

const options = [
  { value: "design", label: "Design" },
  { value: "engineering", label: "Engineering" },
  { value: "research", label: "Research" },
  { value: "support", label: "Support", disabled: true },
]

export default function ComboboxExample() {
  return <Combobox label="Assign to team" placeholder="Find a team" options={options} />
}
