import { Badge } from "@limo-ui/react"

export default function Example() {
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Badge tone="success">Active</Badge>
      <Badge tone="warning">Pending</Badge>
      <Badge tone="danger">Blocked</Badge>
    </div>
  )
}
