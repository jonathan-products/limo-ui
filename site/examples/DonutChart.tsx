import { DonutChart } from "@limo-ui/react"

const data = [
  { label: "Paid", value: 26 },
  { label: "Organic", value: 50 },
  { label: "Direct", value: 24 },
]

export default function Example() {
  return <DonutChart label="Donut Chart" data={data} />
}
