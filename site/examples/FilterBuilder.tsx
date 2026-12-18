import { FilterBuilder } from "@limo-ui/react"

const fields = [
  { id: "title", label: "Title" },
  { id: "owner", label: "Owner" },
  { id: "project", label: "Project" },
]

export default function FilterBuilderExample() {
  return (
    <FilterBuilder
      legend="Issue filters"
      fields={fields}
      defaultValue={[{ field: "project", operator: "equals", value: "Motion" }]}
    />
  )
}
