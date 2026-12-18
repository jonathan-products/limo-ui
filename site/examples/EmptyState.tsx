import { useState } from "react"
import { Button, EmptyState } from "@limo-ui/react"
import { FolderOpen } from "lucide-react"

export default function Example() {
  const [created, setCreated] = useState(false)
  return created ? <p>Untitled project</p> : <EmptyState title="No projects" icon={<FolderOpen size={20} />} action={<Button size="sm" onClick={() => setCreated(true)}>Create project</Button>}>Group your work into projects.</EmptyState>
}
