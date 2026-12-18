import { useState } from "react"
import { Text, Stack, WorkspaceSwitcher } from "@limo-ui/react"

const workspaces = [
  { id: "studio", name: "Studio" },
  { id: "personal", name: "Personal" },
]

export default function Example() {
  const [workspace, setWorkspace] = useState("studio")
  return (
    <Stack align="start">
      <WorkspaceSwitcher workspaces={workspaces} value={workspace} onValueChange={setWorkspace} />
      <Text role="status" size="sm">
        Current: {workspaces.find(({ id }) => id === workspace)?.name}
      </Text>
    </Stack>
  )
}
