import { FunnelChart } from "@limo-ui/react"

const data = [
  { label: "Visitors", value: 900 },
  { label: "Trials", value: 510 },
  { label: "Active", value: 260 },
  { label: "Paid", value: 98 },
]

export default function Example() {
  return <FunnelChart label="Funnel Chart" data={data} />
}
