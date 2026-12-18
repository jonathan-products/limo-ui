import { useState } from "react"
import { PullToRefresh } from "@limo-ui/react"

const headlines = ["Ready for review", "New comments", "Draft updated", "Invitations sent"]

export default function Example() {
  const [refreshes, setRefreshes] = useState(0)
  return (
    <PullToRefresh label="Workspace updates" onRefresh={() => setRefreshes((value) => value + 1)}>
      <strong>{headlines[refreshes % headlines.length]}</strong>
      <ul>
        <li>Design system</li>
        <li>Research index</li>
        <li>Project notes</li>
      </ul>
    </PullToRefresh>
  )
}
