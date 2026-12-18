import { ScatterChart } from "@limo-ui/react"

export default function Example() {
  return (
    <ScatterChart
      label="Trial duration and purchases"
      data={[
        { label: "Pilot", x: 3, value: 8 },
        { label: "Cedar", x: 6, value: 13 },
        { label: "Pine", x: 9, value: 21 },
        { label: "Birch", x: 11, value: 19 },
      ]}
    />
  )
}
