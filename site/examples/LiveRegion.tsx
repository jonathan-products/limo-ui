import { useState } from "react"
import { Button, LiveRegion } from "@limo-ui/react"

export default function Example() {
  const [saves, setSaves] = useState(0)
  return <div><Button variant="secondary" onClick={() => setSaves((count) => count + 1)}>Save draft</Button>{" "}<LiveRegion>{saves > 0 ? "Draft revisions: " + saves : ""}</LiveRegion></div>
}
