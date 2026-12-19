import { useState } from "react"
import { Button, DurationField } from "@limo-ui/react"

export default function Example() {
  const [reservedMinutes, setReservedMinutes] = useState("")
  return (
    <form
      aria-label="Render budget"
      style={{ display: "grid", gap: "var(--limo-space-3)", inlineSize: "min(100%, 22rem)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setReservedMinutes(String(new FormData(event.currentTarget).get("minutes") ?? ""))
      }}
      onReset={({ nativeEvent }) => {
        setTimeout(() => {
          if (!nativeEvent.defaultPrevented) setReservedMinutes("")
        }, 0)
      }}
    >
      <DurationField
        label="Render time"
        name="minutes"
        defaultValue={95}
        max={2880}
        step={5}
        description="Estimate the time this render can use."
        required
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button type="submit">Reserve time</Button>
        <Button type="reset" variant="secondary">
          Reset
        </Button>
      </div>
      {reservedMinutes && (
        <output aria-label="Render reservation">{reservedMinutes} minutes reserved</output>
      )}
    </form>
  )
}
