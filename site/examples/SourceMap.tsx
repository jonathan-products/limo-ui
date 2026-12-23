import { useEffect, useState } from "react"

import {
  Button,
  Segmented,
  SourceMap,
  type SourceMapField,
  type SourceMapReviewStatus,
} from "@limo-ui/react"

type Scenario = "invoice" | "crm"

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

const invoiceFields: SourceMapField[] = [
  {
    id: "vendor",
    label: "Vendor",
    value: "Northwind Traders",
    type: "string",
    spans: locate(invoiceText, "Northwind Traders"),
    confidence: 0.98,
  },
  {
    id: "invoice",
    label: "Invoice #",
    value: "INV-2048",
    spans: locate(invoiceText, "INV-2048"),
    confidence: 0.96,
  },
  {
    id: "total",
    label: "Total due",
    value: "$5,994.00",
    type: "currency",
    spans: [...locate(invoiceText, "Total due"), ...locate(invoiceText, "$5,994.00")],
    confidence: 0.91,
  },
  {
    id: "terms",
    label: "Payment terms",
    value: "Net 30",
    spans: locate(invoiceText, "Net 30"),
    confidence: 0.88,
  },
  {
    id: "po",
    label: "Purchase order",
    value: "PO-7781",
    provenance: "not_in_input",
    confidence: 0.42,
  },
]

const crmFields: SourceMapField[] = [
  {
    id: "company",
    label: "Company",
    value: "Brightline Labs",
    spans: locate(crmText, "Brightline Labs"),
    confidence: 0.94,
  },
  {
    id: "role",
    label: "Role",
    value: "Head of Operations",
    spans: locate(crmText, "Head of Operations"),
    confidence: 0.9,
  },
  {
    id: "budget",
    label: "Budget",
    value: "$48,000",
    spans: locate(crmText, "$48,000"),
    confidence: 0.86,
  },
  {
    id: "renewal",
    label: "Renewal date",
    value: "18 June 2026",
    spans: locate(crmText, "18 June 2026"),
    confidence: 0.93,
  },
  {
    id: "owner",
    label: "Account owner",
    value: "Priya Shah",
    provenance: "lookup",
    lookupSource: "Looked up in CRM",
    confidence: 0.71,
  },
]

function cloneFields(fields: readonly SourceMapField[]) {
  return fields.map((field) => ({ ...field, reviewStatus: field.reviewStatus ?? "unreviewed" }))
}

export default function SourceMapExample() {
  const [scenario, setScenario] = useState<Scenario>("invoice")
  const sourceText = scenario === "invoice" ? invoiceText : crmText
  const seed = scenario === "invoice" ? invoiceFields : crmFields
  const [fields, setFields] = useState(() => cloneFields(seed))
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(seed[0]?.id ?? null)
  const [streaming, setStreaming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setFields(cloneFields(seed))
    setSelectedFieldId(seed[0]?.id ?? null)
    setStreaming(false)
    setLoading(false)
    setError(null)
  }, [scenario, seed])

  useEffect(() => {
    if (!streaming) return
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const timer = window.setTimeout(() => setStreaming(false), reduced ? 0 : fields.length * 280 + 80)
    return () => window.clearTimeout(timer)
  }, [fields.length, streaming])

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
          aria-label="Extraction scenario"
          value={scenario}
          onValueChange={(value) => setScenario(value as Scenario)}
          options={[
            { value: "invoice", label: "Invoice" },
            { value: "crm", label: "CRM email" },
          ]}
        />
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setError(null)
            setLoading(false)
            setStreaming(true)
            setSelectedFieldId(null)
          }}
        >
          Replay extraction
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
          Show loading
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setLoading(false)
            setStreaming(false)
            setError("The extractor timed out before returning fields.")
          }}
        >
          Show error
        </Button>
      </div>
      <SourceMap
        title={scenario === "invoice" ? "Invoice extraction" : "Lead enrichment"}
        sourceText={sourceText}
        fields={fields}
        selectedFieldId={selectedFieldId}
        onSelectedFieldChange={setSelectedFieldId}
        streaming={streaming}
        onCancel={() => setStreaming(false)}
        loading={loading}
        error={error}
        onRetry={() => {
          setError(null)
          setFields(cloneFields(seed))
        }}
        onVerify={(id) => setReview(id, "verified")}
        onFlag={(id) => setReview(id, "flagged")}
        onCorrectField={(id, nextValue) => updateField(id, { correctedValue: nextValue })}
        onRevertField={(id) => updateField(id, { correctedValue: undefined })}
      />
    </div>
  )
}
