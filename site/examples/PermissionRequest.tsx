import { useEffect, useRef, useState } from "react"
import { Button, PermissionRequest, Stack, useLimoLocale } from "@limo-ui/react"

const en = {
  coder: "Coder",
  push: "Push commits to main",
  pushReason: "The release branch is ready and CI is green.",
  pushImpacts: [
    "Push 3 commits to main",
    "Update CHANGELOG.md",
    "Create tag v0.2.0",
    "Notify the release channel",
    "Open a GitHub release",
  ],
  pushDetails: "The grant covers this repository only. Force-push and history rewrites stay blocked.",
  support: "Support Agent",
  refund: "Issue a customer refund",
  invoice: "Invoice INV-2048 · $128.00",
  refundReason: "The customer was charged twice for the same seat.",
  refundImpacts: ["Refund $128.00 to the original card", "Email a receipt to billing@northwind.example"],
  billingError: "The billing service is offline.",
  reset: "Reset examples",
}

const exampleCopy = {
  en,
  "zh-CN": {
    coder: "编程助手",
    push: "向 main 推送提交",
    pushReason: "发布分支已就绪，持续集成检查均已通过。",
    pushImpacts: [
      "向 main 推送 3 个提交",
      "更新 CHANGELOG.md",
      "创建 v0.2.0 标签",
      "通知发布频道",
      "创建 GitHub Release",
    ],
    pushDetails: "授权仅适用于此仓库。强制推送和改写历史记录仍不可用。",
    support: "客服助手",
    refund: "向客户退款",
    invoice: "账单 INV-2048 · 128.00 美元",
    refundReason: "客户的同一席位被重复扣款。",
    refundImpacts: ["原路退回 128.00 美元", "向 billing@northwind.example 发送电子收据"],
    billingError: "账单服务暂不可用。",
    reset: "重置示例",
  },
} satisfies Record<"en" | "zh-CN", typeof en>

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
  const { locale } = useLimoLocale()
  const copy = exampleCopy[locale]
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
        agent={copy.coder}
        title={copy.push}
        target="jonathan-products/limo-ui · main"
        reason={copy.pushReason}
        risk="high"
        impacts={copy.pushImpacts}
        details={<p>{copy.pushDetails}</p>}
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
        agent={copy.support}
        title={copy.refund}
        target={copy.invoice}
        reason={copy.refundReason}
        risk="destructive"
        impacts={copy.refundImpacts}
        alwaysDeny
        onAllow={async (_scope, { signal }) => {
          await wait(signal, 400)
          if (billingFails.current) {
            billingFails.current = false
            return { error: copy.billingError }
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
        {copy.reset}
      </Button>
    </Stack>
  )
}
