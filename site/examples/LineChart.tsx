import { LineChart } from "@limo-ui/react"

const data = [
  { label: "Jan", value: 16 },
  { label: "Feb", value: 30 },
  { label: "Mar", value: 28 },
  { label: "Apr", value: 51 },
]

export default function Example() {
  return <LineChart label="Line Chart" data={data} />
}
