import { useState } from "react"
import { RateLimitNotice } from "@limo-ui/react"

export default function Example() {
  const [limited, setLimited] = useState(true)
  const [resetAt] = useState(() => new Date(Date.now() + 5000))
  return limited ? (
    <RateLimitNotice resetAt={resetAt} onRetry={() => setLimited(false)} />
  ) : (
    <p role="status">Request sent.</p>
  )
}
