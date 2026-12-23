import { useEffect, useRef, useState } from "react"
import { Button, PermissionRequest, Stack } from "@limo-ui/react"

function wait(signal: AbortSignal, ms: number) {
  return new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })
}

export default function Example() {
  const [codingKey, setCodingKey] = useState(0)
  const [billingKey, setBillingKey] = useState(0)
  const billingFails = useRef(true)

  useEffect(() => {
    billingFails.current = true
  }, [billingKey])

  return (
    <Stack style={{ width: "100%" }} align="start" gap={4}>
      <PermissionRequest
        key={"coding-" + codingKey}
        agent="Coder"
        title="Push commits to main"
        target="jonathan-products/limo-ui · main"
        reason="The release branch is ready and CI is green."
        risk="high"
        impacts={[
          "Push 3 commits to main",
          "Update CHANGELOG.md",
          "Create tag v0.2.0",
          "Notify the release channel",
          "Open a GitHub release",
        ]}
        details={
          <p>The grant covers this repository only. Force-push and history rewrites stay blocked.</p>
        }
        onAllow={async (_scope, { signal }) => {
          await wait(signal, 450)
        }}
        onDeny={async ({ signal }) => {
          await wait(signal, 300)
        }}
        onRevoke={async ({ signal }) => {
          await wait(signal, 300)
        }}
        onReset={() => setCodingKey((key) => key + 1)}
      />
      <PermissionRequest
        key={"billing-" + billingKey}
        agent="Support Agent"
        title="Issue a customer refund"
        target="Invoice INV-2048 · $128.00"
        reason="The customer was charged twice for the same seat."
        risk="destructive"
        impacts={["Refund $128.00 to the original card", "Email a receipt to billing@northwind.example"]}
        alwaysDeny
        onAllow={async (_scope, { signal }) => {
          await wait(signal, 400)
          if (billingFails.current) {
            billingFails.current = false
            return { error: "The billing service is offline." }
          }
        }}
        onDeny={async ({ signal }) => {
          await wait(signal, 300)
        }}
        onRevoke={async ({ signal }) => {
          await wait(signal, 300)
        }}
        onReset={() => setBillingKey((key) => key + 1)}
      />
      <Button
        size="sm"
        variant="secondary"
        onClick={() => {
          setCodingKey((key) => key + 1)
          setBillingKey((key) => key + 1)
        }}
      >
        Reset examples
      </Button>
    </Stack>
  )
}
