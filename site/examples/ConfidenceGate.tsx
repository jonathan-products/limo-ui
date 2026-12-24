import { useMemo, useState } from "react"
import {
  Button,
  ConfidenceGate,
  Segmented,
  useLimoLocale,
  type ConfidenceDecision,
  type LimoLocale,
} from "@limo-ui/react"

const support: readonly ConfidenceDecision[] = [
  { id: "s1", label: "Password reset", score: 0.96, correct: true, meta: "Account access" },
  { id: "s2", label: "Track shipment", score: 0.91, correct: true, meta: "Order status" },
  { id: "s3", label: "Update billing address", score: 0.88, correct: true },
  { id: "s4", label: "Cancel subscription", score: 0.84, correct: true },
  { id: "s5", label: "Invoice copy", score: 0.79, correct: true },
  { id: "s6", label: "Change plan", score: 0.76, correct: false, meta: "Asked about annual billing" },
  { id: "s7", label: "Refund request", score: 0.71, correct: true },
  { id: "s8", label: "Login loop", score: 0.67, correct: false },
  { id: "s9", label: "Damaged item", score: 0.61, correct: true },
  { id: "s10", label: "Tax exemption", score: 0.54, correct: false },
  { id: "s11", label: "API rate limit", score: 0.48, correct: true },
  { id: "s12", label: "Unknown intent", score: 0.33, correct: false },
  { id: "s13", label: "Warranty claim", score: 0.22, correct: false },
  { id: "s14", label: "Greeting", score: 0.18, correct: true },
]

const extraction: readonly ConfidenceDecision[] = [
  { id: "e1", label: "Invoice total", score: 0.98, correct: true, meta: "INV-2041 · 1,280.00" },
  { id: "e2", label: "Vendor name", score: 0.93, correct: true, meta: "Northwind Labs" },
  { id: "e3", label: "Invoice date", score: 0.9, correct: true },
  { id: "e4", label: "PO number", score: 0.86, correct: true },
  { id: "e5", label: "Tax amount", score: 0.8, correct: false, meta: "Read 18.00 instead of 28.00" },
  { id: "e6", label: "Currency", score: 0.77, correct: true },
  { id: "e7", label: "Line quantity", score: 0.69, correct: true },
  { id: "e8", label: "Ship-to address", score: 0.58, correct: false },
  { id: "e9", label: "Payment terms", score: 0.44, correct: false },
  { id: "e10", label: "Due date", score: 0.31, correct: true },
]

const datasets = { support, extraction }
type Dataset = keyof typeof datasets
type DemoState = "ready" | "empty" | "loading" | "error" | "disabled"

const copy = {
  en: {
    dataset: "Sample dataset",
    support: "Support",
    extraction: "Extraction",
    supportTitle: "Support routing",
    extractionTitle: "Field extraction",
    states: { ready: "Ready", empty: "Empty", loading: "Loading", error: "Error", disabled: "Disabled" },
    error: "Could not refresh the latest decisions.",
  },
  "zh-CN": {
    dataset: "示例数据集",
    support: "客服分流",
    extraction: "字段提取",
    supportTitle: "客服请求分流",
    extractionTitle: "字段提取分流",
    states: { ready: "就绪", empty: "空数据", loading: "加载中", error: "错误", disabled: "已禁用" },
    error: "无法刷新最新判定。",
  },
} satisfies Record<LimoLocale, {
  dataset: string
  support: string
  extraction: string
  supportTitle: string
  extractionTitle: string
  states: Record<DemoState, string>
  error: string
}>

const translatedFixtures: Record<string, Pick<ConfidenceDecision, "label" | "meta">> = {
  s1: { label: "重置密码", meta: "账户访问" },
  s2: { label: "查询物流", meta: "订单状态" },
  s3: { label: "修改账单地址" },
  s4: { label: "取消订阅" },
  s5: { label: "索取发票副本" },
  s6: { label: "更改套餐", meta: "询问按年付费" },
  s7: { label: "退款请求" },
  s8: { label: "反复要求登录" },
  s9: { label: "商品损坏" },
  s10: { label: "免税申请" },
  s11: { label: "API 速率限制" },
  s12: { label: "未知意图" },
  s13: { label: "保修申请" },
  s14: { label: "问候" },
  e1: { label: "发票总额", meta: "INV-2041 · 1,280.00" },
  e2: { label: "供应商名称", meta: "Northwind Labs" },
  e3: { label: "开票日期" },
  e4: { label: "采购订单号" },
  e5: { label: "税额", meta: "把 28.00 识别成了 18.00" },
  e6: { label: "币种" },
  e7: { label: "明细数量" },
  e8: { label: "收货地址" },
  e9: { label: "付款条件" },
  e10: { label: "到期日" },
}

const states = ["ready", "empty", "loading", "error", "disabled"] as const

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const [dataset, setDataset] = useState<Dataset>("support")
  const [state, setState] = useState<DemoState>("ready")
  const [threshold, setThreshold] = useState(0.75)
  const decisions = useMemo(() => {
    if (state === "empty") return []
    const fixtures = datasets[dataset]
    return locale === "en"
      ? fixtures
      : fixtures.map((decision) => ({ ...decision, ...translatedFixtures[decision.id] }))
  }, [dataset, locale, state])

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)" }}>
      <Segmented
        aria-label={messages.dataset}
        value={dataset}
        onValueChange={(value) => setDataset(value as Dataset)}
        options={[
          { value: "support", label: messages.support },
          { value: "extraction", label: messages.extraction },
        ]}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        {states.map((value) => (
          <Button
            key={value}
            size="sm"
            variant={state === value ? "secondary" : "ghost"}
            aria-pressed={state === value}
            onClick={() => setState(value)}
          >
            {messages.states[value]}
          </Button>
        ))}
      </div>
      <ConfidenceGate
        title={dataset === "support" ? messages.supportTitle : messages.extractionTitle}
        decisions={decisions}
        threshold={threshold}
        onThresholdChange={setThreshold}
        loading={state === "loading"}
        error={state === "error" ? messages.error : undefined}
        onRetry={() => setState("ready")}
        disabled={state === "disabled"}
        rejectAt={dataset === "extraction" ? 0.4 : undefined}
      />
    </div>
  )
}
