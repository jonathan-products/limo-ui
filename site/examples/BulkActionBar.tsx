import { BulkActionBar, Checkbox } from "@limo-ui/react"
import { useState } from "react"

const issues = ["Review motion", "Update tokens", "Check focus styles"]

export default function BulkActionBarExample() {
  const [selected, setSelected] = useState<string[]>(issues.slice(0, 2))
  const [notice, setNotice] = useState("")
  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)" }}>
      {issues.map((issue) => (
        <Checkbox
          key={issue}
          label={issue}
          checked={selected.includes(issue)}
          onCheckedChange={(checked) =>
            setSelected((items) => (checked ? [...items, issue] : items.filter((item) => item !== issue)))
          }
        />
      ))}
      <BulkActionBar
        count={selected.length}
        actions={[
          {
            id: "archive",
            label: "Archive",
            onSelect: () => {
              setNotice(selected.length + " issues archived")
              setSelected([])
            },
          },
        ]}
        onClear={() => setSelected([])}
      />
      {notice && <div role="status">{notice}</div>}
    </div>
  )
}
