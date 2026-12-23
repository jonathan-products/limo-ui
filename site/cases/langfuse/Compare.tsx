import { BarChart, Button, Dialog, Segmented, Select, Textarea } from "@limo-ui/react"
import { ChartColumn, GitCompare, Star } from "lucide-react"
import { useState } from "react"
import { traces, type Trace, type Rating } from "./model"

export type Score = { rating: Rating; note: string }
export type Scores = Record<string, Score>
type Choose = { choose: (id: string) => void }
export const number = (n: number) => n.toLocaleString("en-US")
export const seconds = (ms: number) => (ms / 1000).toFixed(2) + " s"
export const money = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 6 })
const values = [
  { key: "duration", label: "Latency", format: seconds },
  { key: "cost", label: "Cost", format: money },
  { key: "tokens", label: "Tokens", format: number },
] as const

export function Trends({ rows, choose }: Choose & { rows: Trace[] }) {
  const [open, toggle] = useState(false)
  const [metric, select] = useState("duration")
  const field = values.find((v) => v.key === metric)!
  const ordered = [...rows].reverse()
  return (
    <Dialog
      className="lf-surface lf-trends"
      title="Trace metrics"
      description="Filtered runs in time order. Select a bar to inspect its trace."
      open={open}
      onOpenChange={toggle}
      trigger={
        <Button size="sm" variant="ghost" aria-label="Metrics" title="Metrics" disabled={!rows.length}>
          <ChartColumn size={16} />
          <span>Metrics</span>
        </Button>
      }
    >
      <Segmented
        aria-label="Measure"
        value={metric}
        onValueChange={select}
        options={values.map((v) => ({ value: v.key, label: v.label }))}
      />
      <BarChart
        label={field.label + " by start time"}
        formatValue={field.format}
        data={ordered.map((t) => ({ label: t.time + " · " + t.id, value: t[field.key] }))}
        onSelect={(_, i) => {
          toggle(false)
          choose(ordered[i].id)
        }}
      />
    </Dialog>
  )
}

export function Evaluation({
  trace,
  saved,
  save,
}: {
  trace: Trace
  saved?: Score
  save: (id: string, rating: Rating, note: string) => void
}) {
  const [open, toggle] = useState(false)
  const [rating, setRating] = useState<Rating>()
  const [note, write] = useState("")
  return (
    <Dialog
      className="lf-surface"
      title="Evaluate trace"
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setRating(saved?.rating)
          write(saved?.note ?? "")
        }
        toggle(next)
      }}
      trigger={
        <Button className="lf-primary" size="sm" aria-label="Evaluate">
          <Star size={15} fill={saved ? "currentColor" : "none"} />
          Evaluate
        </Button>
      }
    >
      <div className="lf-output">
        <strong>
          {trace.name} · {trace.id}
        </strong>
        <p>{trace.spans[0].output}</p>
      </div>
      <Segmented
        aria-label="Response quality"
        value={rating ?? ""}
        onValueChange={(value) => setRating(value === "Good" ? "Good" : "Poor")}
        options={[
          { value: "Good", label: "Good" },
          { value: "Poor", label: "Poor" },
        ]}
      />
      <label className="lf-note">
        Review note
        <Textarea
          maxLength={600}
          placeholder="What should the agent improve?"
          value={note}
          onChange={(event) => write(event.target.value)}
        />
      </label>
      <div className="lf-row lf-right">
        <Button variant="secondary" onClick={() => toggle(false)}>
          Cancel
        </Button>
        <Button
          disabled={!rating}
          onClick={() => {
            if (rating) save(trace.id, rating, note.trim())
            toggle(false)
          }}
        >
          Save evaluation
        </Button>
      </div>
    </Dialog>
  )
}

function Delta({ value, format }: { value: number; format: (n: number) => string }) {
  return (
    <span className={value > 0 ? "lf-red" : value < 0 ? "lf-ok" : "lf-neutral"}>
      {value > 0 ? "+" : value < 0 ? "−" : ""}
      {format(Math.abs(value))}
    </span>
  )
}
function Comparison({ a, b, scores }: { a: Trace; b: Trace; scores: Scores }) {
  return (
    <>
      <div className="lf-deltas">
        {values.map(({ key, format, label }) => (
          <div key={key}>
            <small>{label}</small>
            <strong>{format(a[key])}</strong>
            <Delta value={a[key] - b[key]} format={format} />
            <small>vs {format(b[key])}</small>
          </div>
        ))}
      </div>
      <div className="lf-answers">
        {[a, b].map((trace, i) => (
          <article key={trace.id} className="lf-output">
            <small>
              {i === 0 ? "Current" : "Baseline"} · {trace.id} · {trace.status}
            </small>
            <p>{trace.spans[0].output}</p>
            {scores[trace.id] && (
              <p>
                <strong>{scores[trace.id].rating}</strong> {scores[trace.id].note}
              </p>
            )}
          </article>
        ))}
      </div>
      <table className="lf-breakdown">
        <caption>Call differences · current minus baseline</caption>
        <thead>
          <tr>
            <th>Observation</th>
            <th>Latency</th>
            <th>Cost</th>
          </tr>
        </thead>
        <tbody>
          {a.spans
            .filter((call) => call.kind === "Model" || call.kind === "Tool")
            .map((call) => {
              const other = b.spans.find((s) => s.id === call.id)!
              return (
                <tr key={call.id}>
                  <th>
                    {call.name}
                    {call.name !== other.name && <small> vs {other.name}</small>}
                    {call.model && (
                      <small>
                        {call.model} vs {other.model}
                      </small>
                    )}
                  </th>
                  <td>
                    <Delta value={call.duration - other.duration} format={seconds} />
                  </td>
                  <td>
                    <Delta value={call.cost - other.cost} format={money} />
                  </td>
                </tr>
              )
            })}
        </tbody>
      </table>
    </>
  )
}
export function Compare({ trace, choose, scores }: Choose & { trace: Trace; scores: Scores }) {
  const [open, toggle] = useState(false)
  const [id, setId] = useState("")
  const candidates = traces.filter((t) => t.id !== trace.id)
  const baseline =
    candidates.find((t) => t.id === id) ?? candidates.find((t) => t.name === trace.name) ?? candidates[0]
  return (
    <Dialog
      className="lf-surface lf-compare"
      title="Compare runs"
      open={open}
      onOpenChange={(next) => {
        if (next) setId("")
        toggle(next)
      }}
      trigger={
        <Button variant="secondary" size="sm" title="Compare" aria-label="Compare">
          <GitCompare size={16} />
          <span>Compare</span>
        </Button>
      }
    >
      <strong>
        {trace.name} · {trace.id}
      </strong>
      <div className="lf-baseline">
        <small>Baseline</small>
        <Select
          aria-label="Baseline"
          options={candidates.map((t) => ({ value: t.id, label: t.name + " · " + t.id }))}
          value={baseline.id}
          onValueChange={setId}
        />
      </div>
      <Comparison a={trace} b={baseline} scores={scores} />
      <div className="lf-row lf-right">
        <Button variant="secondary" onClick={() => toggle(false)}>
          Close comparison
        </Button>
        <Button
          onClick={() => {
            toggle(false)
            choose(baseline.id)
          }}
        >
          Open baseline
        </Button>
      </div>
    </Dialog>
  )
}
