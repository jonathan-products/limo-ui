import { useState } from "react"
import { Field, SearchField } from "@limo-ui/react"

const topics = ["Accessibility", "Color tokens", "Keyboard navigation", "Layouts"]

export default function Example() {
  const [query, setQuery] = useState("")
  const matches = topics.filter((topic) => topic.toLowerCase().includes(query.trim().toLowerCase()))
  return (
    <div className="limo-form">
      <Field label="Filter topics">
        <SearchField value={query} onValueChange={setQuery} placeholder="e.g. color" />
      </Field>
      <div role="status">{matches.length ? matches.join(", ") : "No topics match."}</div>
    </div>
  )
}
