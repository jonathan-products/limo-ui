import { useState } from "react"
import { Progress, Button } from "@limo-ui/react"

export default function Example() {
  const [value, setValue] = useState(60)
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Progress label={"Importing · " + value + "%"} value={value} />
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setValue(value === 100 ? 0 : Math.min(100, value + 20))}
      >
        {value === 100 ? "Reset" : "Advance"}
      </Button>
    </div>
  )
}
