import { Separator } from "@limo-ui/react"

export default function Example() {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <span>Personal workspace</span>
      <Separator />
      <span>Shared spaces</span>
    </div>
  )
}
