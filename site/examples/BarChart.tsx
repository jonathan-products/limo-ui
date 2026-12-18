import { BarChart } from "@limo-ui/react"

const data = [
  { label: "North", value: 21 },
  { label: "East", value: 33 },
  { label: "Central", value: -8 },
  { label: "West", value: 23 },
]

export default function Example() {
  return <BarChart label="Bar Chart" data={data} />
}
