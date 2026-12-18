import { Sparkline } from "@limo-ui/react"

const data = [
  { label: "Mon", value: 18 },
  { label: "Tue", value: 24 },
  { label: "Wed", value: 23 },
  { label: "Thu", value: 42 },
  { label: "Fri", value: 36 },
]

export default function Example() {
  return <Sparkline label="Sparkline" data={data} />
}
