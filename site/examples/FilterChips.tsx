import { Button, FilterChips } from "@limo-ui/react"
import { useState } from "react"

const saved = [
  { id: "open", label: "Status: Open" },
  { id: "assigned", label: "Assigned to me" },
  { id: "updated", label: "Updated this week" },
]

export default function FilterChipsExample() {
  const [filters, setFilters] = useState(saved)
  return filters.length ? (
    <FilterChips
      label="Active issue filters"
      filters={filters}
      onRemove={(id) => setFilters(filters.filter((item) => item.id !== id))}
    />
  ) : (
    <Button variant="secondary" onClick={() => setFilters(saved)}>
      Restore filters
    </Button>
  )
}
