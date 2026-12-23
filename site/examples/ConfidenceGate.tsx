import { useMemo, useState } from "react"
import { Button, ConfidenceGate, Segmented, type ConfidenceDecision } from "@limo-ui/react"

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

const datasets = {
  support: { label: "Support routing", decisions: support },
  extraction: { label: "Field extraction", decisions: extraction },
} as const

type Dataset = keyof typeof datasets
type DemoState = "ready" | "empty" | "loading" | "error" | "disabled"

export default function Example() {
  const [dataset, setDataset] = useState<Dataset>("support")
  const [state, setState] = useState<DemoState>("ready")
  const [threshold, setThreshold] = useState(0.75)
  const decisions = useMemo(() => (state === "empty" ? [] : datasets[dataset].decisions), [dataset, state])

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-3)" }}>
      <Segmented
        aria-label="Sample dataset"
        value={dataset}
        onValueChange={(value) => setDataset(value as Dataset)}
        options={[
          { value: "support", label: "Support" },
          { value: "extraction", label: "Extraction" },
        ]}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--limo-space-2)" }}>
        {(
          [
            ["ready", "Ready"],
            ["empty", "Empty"],
            ["loading", "Loading"],
            ["error", "Error"],
            ["disabled", "Disabled"],
          ] as const
        ).map(([value, label]) => (
          <Button
            key={value}
            size="sm"
            variant={state === value ? "secondary" : "ghost"}
            aria-pressed={state === value}
            onClick={() => setState(value)}
          >
            {label}
          </Button>
        ))}
      </div>
      <ConfidenceGate
        title={datasets[dataset].label}
        decisions={decisions}
        threshold={threshold}
        onThresholdChange={setThreshold}
        loading={state === "loading"}
        error={state === "error" ? "Could not refresh the latest decisions." : undefined}
        onRetry={() => setState("ready")}
        disabled={state === "disabled"}
        rejectAt={dataset === "extraction" ? 0.4 : undefined}
      />
    </div>
  )
}
