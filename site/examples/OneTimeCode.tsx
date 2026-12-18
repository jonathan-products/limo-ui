import { Button } from "@limo-ui/react"
import { useId, useState } from "react"
import { OneTimeCode } from "@limo-ui/react"

const sampleCode = "483105"

export default function Example() {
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
        Verification code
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
        {status === "ready" && `Try ${sampleCode}.`}
        {status === "invalid" && "Code does not match."}
        {status === "verified" && "Code verified."}
      </p>
      <div>
        <Button type="submit">Verify code</Button>
      </div>
    </form>
  )
}
