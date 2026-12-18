import { Meter } from "@limo-ui/react"

export default function Example() {
  return <Meter label="Storage used · 64 GB / 100 GB" value={64} max={100} high={85} />
}
