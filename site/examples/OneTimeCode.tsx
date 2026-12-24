import { useLimoLocale, type LimoLocale, Button } from "@limo-ui/react"
import { useId, useState } from "react"
import { OneTimeCode } from "@limo-ui/react"

const en = {
  label: "Verification code",
  try: "Try {code}.",
  invalid: "Code does not match.",
  verified: "Code verified.",
  verify: "Verify code",
}
const copy = {
  en,
  "zh-CN": {
    label: "验证码",
    try: "试试 {code}。",
    invalid: "验证码不匹配。",
    verified: "验证码验证通过。",
    verify: "验证验证码",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const sampleCode = "483105"

export default function Example() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const id = useId()
  const [status, setStatus] = useState<"ready" | "invalid" | "verified">("ready")

  return (
    <form
      className="limo-field"
      onSubmit={(event) => {
        event.preventDefault()
        const code = new FormData(event.currentTarget).get("code")
        setStatus(code === sampleCode ? "verified" : "invalid")
      }}
    >
      <label className="limo-field-label" htmlFor={id}>
        {m.label}
      </label>
      <OneTimeCode
        id={id}
        name="code"
        required
        invalid={status === "invalid"}
        aria-describedby={id + "-feedback"}
        onValueChange={() => setStatus("ready")}
      />
      <p
        className={status === "invalid" ? "limo-field-error" : "limo-field-hint"}
        id={id + "-feedback"}
        role="status"
      >
        {status === "ready" && m.try.replace("{code}", sampleCode)}
        {status === "invalid" && m.invalid}
        {status === "verified" && m.verified}
      </p>
      <div>
        <Button type="submit">{m.verify}</Button>
      </div>
    </form>
  )
}
