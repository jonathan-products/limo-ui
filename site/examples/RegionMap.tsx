import { useState } from "react"
import { RegionMap } from "@limo-ui/react"

export default function Example() {
  const [selection, setSelection] = useState("Select a district")
  return (
    <div>
      <RegionMap
        label="Deliveries by district"
        viewBox="0 0 150 104"
        regions={[
          { label: "Cliffside", value: 33, path: "M20 14L85 8L96 46L58 94L17 70Z" },
          { label: "Harbor", value: 71, path: "M85 8L135 22L141 75L58 94L96 46Z" },
        ]}
        onSelect={(region) => setSelection(region.label + ": " + region.value)}
      />
      <p role="status">{selection}</p>
    </div>
  )
}
