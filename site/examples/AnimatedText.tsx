import { useState } from "react"
import { AnimatedText, Button } from "@limo-ui/react"
import { RotateCcw } from "lucide-react"

export default function Example() {
  const [run, setRun] = useState(0)
  return (
    <div style={{ textAlign: "center" }}>
      <p
        style={{
          fontSize: 30,
          fontWeight: 500,
          lineHeight: 1.26,
          letterSpacing: "-.045em",
          maxWidth: 245,
          margin: "15px auto 20px",
        }}
      >
        <AnimatedText key={run} text="Great design is in the details." highlight={["details."]} />
      </p>
      <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
        <RotateCcw size={13} />
        Replay
      </Button>
    </div>
  )
}
