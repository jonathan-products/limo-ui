import { IntegrationDirectory, type IntegrationListing } from "@limo-ui/react"
import { useState } from "react"

const integrations: IntegrationListing[] = [
  {
    id: "calendar",
    name: "Team calendar",
    description: "Bring shared events into the workspace.",
    category: "Scheduling",
    status: "connected",
  },
  {
    id: "notebook",
    name: "Studio notebook",
    description: "Open project notes from a linked library.",
    category: "Knowledge",
  },
  {
    id: "grid",
    name: "Issue tracker",
    description: "Sync the status of linked issues.",
    category: "Planning",
    status: "unavailable",
  },
]

export default function IntegrationDirectoryExample() {
  const [active, setActive] = useState<string>()
  return (
    <>
      <IntegrationDirectory label="Workspace integrations" integrations={integrations} onOpen={setActive} />
      {active && <div role="status">Selected {integrations.find((item) => item.id === active)?.name}</div>}
    </>
  )
}
