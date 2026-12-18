import { Heatmap } from "@limo-ui/react"

export default function Example() {
  return (
    <Heatmap
      label="Support messages"
      columns={["AM", "PM"]}
      rows={[
        { label: "Mon", values: [18, 28] },
        { label: "Tue", values: [13, 22] },
        { label: "Wed", values: [31, 11] },
      ]}
    />
  )
}
