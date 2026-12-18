import { Toggle } from "@limo-ui/react"

export default function Example() {
  return (
    <div
      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap" }}
    >
      <Toggle aria-label="Bold">
        <b>B</b>
      </Toggle>
      <Toggle aria-label="Italic">
        <i>I</i>
      </Toggle>
      <Toggle aria-label="Underline">
        <u>U</u>
      </Toggle>
    </div>
  )
}
