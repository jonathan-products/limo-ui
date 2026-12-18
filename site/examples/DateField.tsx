import { useState } from "react"
import { Button, DateField } from "@limo-ui/react"

export default function Example() {
  const [date, setDate] = useState("")

  return (
    <form
      style={{ display: "grid", gap: "var(--limo-space-3)" }}
      onSubmit={(event) => {
        event.preventDefault()
        setDate(String(new FormData(event.currentTarget).get("dispatchDate") ?? ""))
      }}
      onReset={() => setDate("")}
    >
      <DateField
        label="Dispatch date"
        description="Choose a date in February or March 2028."
        name="dispatchDate"
        defaultValue="2028-02-29"
        min="2028-02-01"
        max="2028-03-31"
        required
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        <Button type="submit">Preview date</Button>
        <Button type="reset" variant="secondary">
          Reset
        </Button>
      </div>
      {date && <output>Dispatch date: {date}</output>}
    </form>
  )
}
