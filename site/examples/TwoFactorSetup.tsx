import { TwoFactorSetup } from "@limo-ui/react"

export default function Example() {
  return (
    <TwoFactorSetup setupKey="EXAMPLE-SETUP-KEY" codeLength={6} onVerify={(code) => code === "123456"} />
  )
}
