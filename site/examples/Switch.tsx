import { Switch } from "@limo-ui/react"

export default function Example() {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Switch label="Push notifications" defaultChecked />
      <Switch label="Weekly summary" />
    </div>
  )
}
