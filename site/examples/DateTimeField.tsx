import { useState } from "react"
import { Button, DateTimeField } from "@limo-ui/react"

export default function Example() {
  const [handoffTime, setHandoffTime] = useState("")

  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-3)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setHandoffTime(String(new FormData(event.currentTarget).get("handoffTime") ?? ""))
      }}
      onReset={({ nativeEvent }) => {
        // A later listener on the document can still cancel the native reset.
        setTimeout(() => {
          if (!nativeEvent.defaultPrevented) setHandoffTime("")
        }, 0)
      }}
    >
      <DateTimeField
        label="Handoff time"
        description="Use warehouse time on February 29, 09:00–17:00."
        name="handoffTime"
        defaultValue="2028-02-29T09:00"
        min="2028-02-29T09:00"
        max="2028-02-29T17:00"
        step={900}
        required
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button type="submit">Confirm handoff</Button>
        <Button type="reset" variant="secondary">
          Reset
        </Button>
      </div>
      {handoffTime && <output>Handoff time: {handoffTime}</output>}
    </form>
  )
}
