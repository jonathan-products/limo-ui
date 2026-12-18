import { useState } from "react"
import { HoldToConfirm } from "@limo-ui/react"

export default function Example() {
  const [count, setCount] = useState(0)

  return (
    <div className="limo-field">
      <div>
        <HoldToConfirm
          confirmTitle="Remove the sample draft?"
          confirmDescription="The sample draft will be removed from this preview."
          confirmLabel="Remove draft"
          onConfirm={() => setCount((previous) => previous + 1)}
        >
          Hold to remove
        </HoldToConfirm>
      </div>
      <p className="limo-field-hint" role="status">
        {count > 0 ? `Drafts removed: ${count}.` : "Sample draft: Meeting notes"}
      </p>
    </div>
  )
}
