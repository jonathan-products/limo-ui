import { CombinedChart } from "@limo-ui/react"

export default function Example() {
  return (
    <CombinedChart
      label="Sales and targets"
      data={[
        { label: "January", value: 22, comparison: 28 },
        { label: "February", value: 30, comparison: 30 },
        { label: "March", value: 46, comparison: 32 },
      ]}
    />
  )
}
