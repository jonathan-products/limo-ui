import { useState } from "react"
import { Slider } from "@limo-ui/react"

export default function Example() {
  const [value, setValue] = useState(65)
  return (
    <Slider value={value} min={0} max={100} label={"Volume · " + value + "%"} onValueChange={setValue} />
  )
}
