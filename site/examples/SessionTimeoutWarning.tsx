import { useState } from "react"
import { SessionTimeoutWarning } from "@limo-ui/react"

export default function Example() {
  const [deadline, setDeadline] = useState(() => Date.now() + 45000)
  return <SessionTimeoutWarning expiresAt={deadline} onExtend={() => setDeadline(Date.now() + 60000)} />
}
