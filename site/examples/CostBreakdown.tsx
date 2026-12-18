import { CostBreakdown } from "@limo-ui/react"

export default function Example() {
  return (
    <CostBreakdown
      costs={[
        { id: "in", label: "Input", amount: 0.26 },
        { id: "out", label: "Output", amount: 0.74 },
        { id: "cache", label: "Cache credit", amount: -0.18 },
      ]}
    />
  )
}
