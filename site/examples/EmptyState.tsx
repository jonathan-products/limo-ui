import { Button, Card, EmptyState } from "@limo-ui/react"
import { useEffect, useRef, useState } from "react"

export default function Example() {
  const [archivedOnly, setArchivedOnly] = useState(true)
  const resultsHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!archivedOnly) resultsHeading.current?.focus()
  }, [archivedOnly])

  if (archivedOnly) {
    return (
      <EmptyState
        title="No archived projects"
        description="Clear the filter to see your active projects."
        action={
          <Button variant="secondary" onClick={() => setArchivedOnly(false)}>
            Clear filter
          </Button>
        }
      />
    )
  }

  return (
    <Card style={{ padding: "var(--limo-space-4)" }}>
      <h2 ref={resultsHeading} tabIndex={-1} style={{ fontSize: "1rem", margin: 0 }}>
        Active projects
      </h2>
      <ul style={{ marginBlockEnd: 0, paddingInlineStart: "var(--limo-space-5)" }}>
        <li>Brand refresh</li>
        <li>Customer portal</li>
      </ul>
    </Card>
  )
}
