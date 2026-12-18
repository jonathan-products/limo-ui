import { WaterfallChart } from "@limo-ui/react"

const data = [
  { label: "Opening", value: 42 },
  { label: "Sales", value: 33 },
  { label: "Refunds", value: -15 },
  { label: "Renewals", value: 10 },
]

export default function Example() {
  return <WaterfallChart label="Waterfall Chart" data={data} />
}
