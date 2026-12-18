import { Spinner } from "@limo-ui/react"

export default function Example() {
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Spinner size={14} />
      <Spinner size={22} />
      <Spinner size={32} />
    </div>
  )
}
