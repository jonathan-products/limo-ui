import { Checkbox } from "@limo-ui/react"

export default function Example() {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Checkbox label="Include comments" defaultChecked />
      <Checkbox label="Include version history" />
    </div>
  )
}
