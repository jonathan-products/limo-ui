import { useState } from "react"
import { Tooltip, Button } from "@limo-ui/react"

export default function Example() {
  const [saved, setSaved] = useState(false)
  return (
    <Tooltip
      content="Save this page to your reading list"
      trigger={
        <Button variant="secondary" onClick={() => setSaved(!saved)}>
          {saved ? "Saved" : "Bookmark"}
        </Button>
      }
    />
  )
}
