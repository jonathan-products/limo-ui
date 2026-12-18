import { useState } from "react"
import { Button, ErrorState } from "@limo-ui/react"
import { CircleAlert } from "lucide-react"

export default function Example() {
  const [ready, setReady] = useState(false)
  return ready ? <p role="status">Reports are ready.</p> : <ErrorState title="Reports unavailable" icon={<CircleAlert size={20} />} action={<Button size="sm" variant="secondary" onClick={() => setReady(true)}>Retry</Button>}>The last request timed out.</ErrorState>
}
