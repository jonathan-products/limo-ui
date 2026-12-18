import { RadarChart } from "@limo-ui/react"

const data = [
  { label: "Quality", value: 76 },
  { label: "Cost", value: 48 },
  { label: "Speed", value: 83 },
  { label: "Uptime", value: 95 },
  { label: "Coverage", value: 62 },
]

export default function Example() {
  return <RadarChart label="Radar Chart" data={data} />
}
