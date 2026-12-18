import { useState } from "react"
import { AudioTrim, type TrimRange } from "@limo-ui/react"

export default function Example() {
  const [selection, setSelection] = useState<TrimRange>()
  return (
    <div>
      <AudioTrim duration={9} src="./media/roadmap-chime.mp3" onApply={setSelection} />
      {selection && (
        <output>
          Trim saved: {selection.start.toFixed(2)}–{selection.end.toFixed(2)} s
        </output>
      )}
    </div>
  )
}
