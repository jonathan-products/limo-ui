import { Skeleton } from "@limo-ui/react"

export default function Example() {
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Skeleton style={{ height: 38, width: 38, borderRadius: "50%" }} />
      <Skeleton style={{ height: 12, width: 190 }} />
      <Skeleton style={{ height: 12, width: 130 }} />
    </div>
  )
}
