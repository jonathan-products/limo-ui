import { useState } from "react"
import { SwipeActions } from "@limo-ui/react"

export default function Example() {
  const [pinned, setPinned] = useState(false)
  const [archived, setArchived] = useState(false)
  return (
    <SwipeActions
      label="Design notes"
      actions={[
        { id: "pin", label: pinned ? "Unpin" : "Pin", onSelect: () => setPinned(!pinned) },
        { id: "archive", label: archived ? "Restore" : "Archive", onSelect: () => setArchived(!archived) },
      ]}
    >
      <strong>Design notes</strong>
      {archived ? " · Archived" : pinned ? " · Pinned" : ""}
    </SwipeActions>
  )
}
