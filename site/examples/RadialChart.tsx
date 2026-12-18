import { RadialChart } from "@limo-ui/react"

const data = [
  { label: "Desktop", value: 78 },
  { label: "Tablet", value: 51 },
  { label: "Mobile", value: 92 },
]

export default function Example() {
  return <RadialChart label="Radial Chart" data={data} />
}
