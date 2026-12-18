import { useState } from "react"
import { Stepper, Button } from "@limo-ui/react"

export default function Example() {
  const [step, setStep] = useState(1)
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Stepper current={step} steps={["Account", "Plan", "Confirm"]} onStepChange={setStep} />
      <Button size="sm" variant="secondary" onClick={() => setStep((step + 1) % 3)}>
        {step === 2 ? "Start over" : "Next step"}
      </Button>
    </div>
  )
}
