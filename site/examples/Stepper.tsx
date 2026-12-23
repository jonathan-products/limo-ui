import { useRef, useState } from "react"
import { useLimoLocale, type LimoLocale, Stepper, Button } from "@limo-ui/react"

const en = {
  Account: "Account",
  Plan: "Plan",
  Confirm: "Confirm",
  "Start over": "Start over",
  "Next step": "Next step",
  Progress: "Progress",
}
const copy = {
  en,
  "zh-CN": {
    Account: "账户",
    Plan: "方案",
    Confirm: "确认",
    "Start over": "重新开始",
    "Next step": "下一步",
    Progress: "进度",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const t = (key: keyof typeof en) => messages[key]
  const [step, setStep] = useState(1)
  const next = useRef<HTMLButtonElement>(null)
  function revisit(index: number) {
    setStep(index)
    next.current?.focus({ preventScroll: true })
  }
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Stepper
        current={step}
        aria-label={t("Progress")}
        steps={[t("Account"), t("Plan"), t("Confirm")]}
        onStepChange={revisit}
      />
      <Button ref={next} size="sm" variant="secondary" onClick={() => setStep((step + 1) % 3)}>
        {step === 2 ? t("Start over") : t("Next step")}
      </Button>
    </div>
  )
}
