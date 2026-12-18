import { useState } from "react"
import { Button, Popconfirm } from "@limo-ui/react"

export default function Example() {
  const [removed, setRemoved] = useState(0)
  return (
    <div className="limo-field">
      <div>
        <Popconfirm
          trigger={<Button variant="secondary">Remove sample</Button>}
          title="Remove the sample draft?"
          description="The draft will be removed from this preview."
          confirmLabel="Remove draft"
          confirmVariant="danger"
          onConfirm={() => setRemoved((previous) => previous + 1)}
        />
      </div>
      <p className="limo-field-hint" role="status">
        {removed > 0 ? `Drafts removed: ${removed}.` : "Sample draft: Meeting notes"}
      </p>
    </div>
  )
}
