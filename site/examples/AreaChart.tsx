import { AreaChart } from "@limo-ui/react"

const data = [
  { label: "Mon", value: 28 },
  { label: "Tue", value: 32 },
  { label: "Wed", value: 13 },
  { label: "Thu", value: 41 },
  { label: "Fri", value: 47 },
]

export default function Example() {
  return <AreaChart label="Area Chart" data={data} />
}
