import { useRef, useState } from "react"
import { Stepper, Button } from "@limo-ui/react"

export default function Example() {
  const [step, setStep] = useState(1)
  const next = useRef<HTMLButtonElement>(null)
  function revisit(index: number) {
    setStep(index)
    next.current?.focus({ preventScroll: true })
  }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Stepper current={step} steps={["Account", "Plan", "Confirm"]} onStepChange={revisit} />
      <Button ref={next} size="sm" variant="secondary" onClick={() => setStep((step + 1) % 3)}>
        {step === 2 ? "Start over" : "Next step"}
      </Button>
    </div>
  )
}
