import { useEffect, useRef, useState } from "react"

import {
  Button,
  Segmented,
  SourceMap,
  useLimoLocale,
  type LimoLocale,
  type SourceMapField,
  type SourceMapReviewStatus,
} from "@limo-ui/react"

type Scenario = "invoice" | "crm"

interface DemoField extends SourceMapField {
  labelZh: string
  typeZh?: string
  lookupSourceZh?: string
}

const messages = {
  en: {
    scenario: "Extraction scenario",
    invoice: "Invoice",
    crm: "CRM email",
    invoiceTitle: "Invoice extraction",
    crmTitle: "Lead enrichment",
    replay: "Replay extraction",
    showLoading: "Show loading",
    showError: "Show error",
    timeout: "The extractor timed out before returning fields.",
    extracting: "Extracting fields…",
    waiting: "Waiting for the next field…",
    cancel: "Cancel",
  },
  "zh-CN": {
    scenario: "提取场景",
    invoice: "发票",
    crm: "CRM 邮件",
    invoiceTitle: "发票字段提取",
    crmTitle: "客户资料补全",
    replay: "重播提取",
    showLoading: "展示加载状态",
    showError: "展示错误状态",
    timeout: "提取超时，未返回字段。",
    extracting: "正在提取字段…",
    waiting: "正在等待下一个字段…",
    cancel: "取消",
  },
} satisfies Record<LimoLocale, Record<string, string>>

const invoiceText = `Northwind Traders
Invoice INV-2048
Bill to: Harbor & Co.

Line items
Design retainer ................ $2,400.00
Implementation sprint .......... $3,150.00
Subtotal ....................... $5,550.00
Tax (8%) ....................... $444.00
Total due ...................... $5,994.00

Payment terms: Net 30 from 12 March 2026.
Please remit to Northwind Traders, account ending 4419.`

const crmText = `From: Lena Cho <lena@brightline.example>
Subject: Renewal for the analytics workspace

Hi team,

Brightline Labs is ready to renew. Our budget for the next term is $48,000,
and we would like to keep Priya Shah as the account owner. The current
contract ends on 18 June 2026.

Could you send the updated order form this week?

Thanks,
Lena Cho
Head of Operations`

function locate(source: string, snippet: string) {
  const start = source.indexOf(snippet)
  return start < 0 ? [] : [{ start, end: start + snippet.length }]
}

const invoiceFields: DemoField[] = [
  {
    id: "vendor",
    label: "Vendor",
    labelZh: "供应商",
    value: "Northwind Traders",
    type: "string",
    typeZh: "文本",
    spans: locate(invoiceText, "Northwind Traders"),
    confidence: 0.98,
  },
  {
    id: "invoice",
    label: "Invoice #",
    labelZh: "发票编号",
    value: "INV-2048",
    spans: locate(invoiceText, "INV-2048"),
    confidence: 0.96,
  },
  {
    id: "total",
    label: "Total due",
    labelZh: "应付金额",
    value: "$5,994.00",
    type: "currency",
    typeZh: "金额",
    spans: [...locate(invoiceText, "Total due"), ...locate(invoiceText, "$5,994.00")],
    confidence: 0.91,
  },
  {
    id: "terms",
    label: "Payment terms",
    labelZh: "付款条款",
    value: "Net 30",
    spans: locate(invoiceText, "Net 30"),
    confidence: 0.88,
  },
  {
    id: "po",
    label: "Purchase order",
    labelZh: "采购订单",
    value: "PO-7781",
    provenance: "not_in_input",
    confidence: 0.42,
  },
]

const crmFields: DemoField[] = [
  {
    id: "company",
    label: "Company",
    labelZh: "公司",
    value: "Brightline Labs",
    spans: locate(crmText, "Brightline Labs"),
    confidence: 0.94,
  },
  {
    id: "role",
    label: "Role",
    labelZh: "职位",
    value: "Head of Operations",
    spans: locate(crmText, "Head of Operations"),
    confidence: 0.9,
  },
  {
    id: "budget",
    label: "Budget",
    labelZh: "预算",
    value: "$48,000",
    spans: locate(crmText, "$48,000"),
    confidence: 0.86,
  },
  {
    id: "renewal",
    label: "Renewal date",
    labelZh: "续约日期",
    value: "18 June 2026",
    spans: locate(crmText, "18 June 2026"),
    confidence: 0.93,
  },
  {
    id: "owner",
    label: "Account owner",
    labelZh: "客户负责人",
    value: "Priya Shah",
    provenance: "lookup",
    lookupSource: "Looked up in CRM",
    lookupSourceZh: "从 CRM 查询",
    confidence: 0.71,
  },
]

function cloneFields(fields: readonly DemoField[]) {
  return fields.map((field) => ({ ...field, reviewStatus: field.reviewStatus ?? "unreviewed" }))
}

export default function SourceMapExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [scenario, setScenario] = useState<Scenario>("invoice")
  const sourceText = scenario === "invoice" ? invoiceText : crmText
  const seed = scenario === "invoice" ? invoiceFields : crmFields
  const [fields, setFields] = useState(() => cloneFields(seed))
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(seed[0]?.id ?? null)
  const [streaming, setStreaming] = useState(false)
  const [replayId, setReplayId] = useState(0)
  // Null means the initial complete fixture; a number is the received prefix.
  const [receivedCount, setReceivedCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const replayButton = useRef<HTMLButtonElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)

  function changeScenario(next: Scenario) {
    if (next === scenario) return
    const nextFields = next === "invoice" ? invoiceFields : crmFields
    setScenario(next)
    setFields(cloneFields(nextFields))
    setSelectedFieldId(nextFields[0]?.id ?? null)
    setStreaming(false)
    setReceivedCount(null)
    setLoading(false)
    setError(false)
  }

  useEffect(() => {
    if (!streaming) return
    const finish = () => {
      const cancel = cancelButton.current
      if (cancel && cancel.ownerDocument.activeElement === cancel) replayButton.current?.focus()
      setStreaming(false)
    }
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (reduced) {
      setReceivedCount(null)
      finish()
      return
    }
    const next = Math.min((receivedCount ?? 0) + 1, fields.length)
    const timer = window.setTimeout(() => {
      setReceivedCount(next)
      if (next >= fields.length) finish()
    }, 280)
    return () => window.clearTimeout(timer)
  }, [fields.length, receivedCount, replayId, streaming])

  function updateField(id: string, patch: Partial<SourceMapField>) {
    setFields((current) => current.map((field) => (field.id === id ? { ...field, ...patch } : field)))
  }

  function setReview(id: string, reviewStatus: SourceMapReviewStatus) {
    updateField(id, { reviewStatus })
  }

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)", alignItems: "center" }}>
        <Segmented
          aria-label={copy.scenario}
          value={scenario}
          onValueChange={(value) => changeScenario(value as Scenario)}
          options={[
            { value: "invoice", label: copy.invoice },
            { value: "crm", label: copy.crm },
          ]}
        />
        <Button
          size="sm"
          variant="secondary"
          ref={replayButton}
          onClick={() => {
            setError(false)
            setLoading(false)
            setReceivedCount(0)
            setReplayId((id) => id + 1)
            setStreaming(true)
            setSelectedFieldId(null)
          }}
        >
          {copy.replay}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setStreaming(false)
            setLoading(true)
            window.setTimeout(() => setLoading(false), 700)
          }}
        >
          {copy.showLoading}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setLoading(false)
            setStreaming(false)
            setError(true)
          }}
        >
          {copy.showError}
        </Button>
      </div>
      {streaming && (
        <div className="limo-source-map-streaming">
          <span role="status">{copy.extracting}</span>
          <Button
            size="sm"
            variant="secondary"
            ref={cancelButton}
            onClick={() => {
              setStreaming(false)
              replayButton.current?.focus()
            }}
          >
            {copy.cancel}
          </Button>
        </div>
      )}
      <SourceMap
        title={scenario === "invoice" ? copy.invoiceTitle : copy.crmTitle}
        sourceText={sourceText}
        emptyMessage={streaming ? copy.waiting : undefined}
        fields={
          locale === "zh-CN"
            ? fields.slice(0, receivedCount ?? fields.length).map((field) => ({
                ...field,
                label: field.labelZh,
                type: field.typeZh ?? field.type,
                lookupSource: field.lookupSourceZh ?? field.lookupSource,
              }))
            : fields.slice(0, receivedCount ?? fields.length)
        }
        selectedFieldId={selectedFieldId}
        onSelectedFieldChange={setSelectedFieldId}
        loading={loading}
        error={error ? copy.timeout : undefined}
        onRetry={() => {
          setError(false)
        }}
        onVerify={(id) => setReview(id, "verified")}
        onFlag={(id) => setReview(id, "flagged")}
        onCorrectField={(id, nextValue) => updateField(id, { correctedValue: nextValue })}
        onRevertField={(id) => updateField(id, { correctedValue: undefined })}
      />
    </div>
  )
}
