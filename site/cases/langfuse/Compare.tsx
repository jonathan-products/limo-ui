import { BarChart, Button, Dialog, Segmented, Select, Textarea } from "@limo-ui/react"
import { ChartColumn, GitCompare, Star } from "lucide-react"
import { useState } from "react"
import type { Trace, Rating } from "./model"
import { compareCopy } from "./compare-copy"

export type Score = { rating: Rating; note: string }
export type Scores = Record<string, Score>
type Localized = { locale: keyof typeof compareCopy }
type Choose = Localized & { choose: (id: string) => void }
export const number = (n: number) => n.toLocaleString("en-US")
export const seconds = (ms: number) => (ms / 1000).toFixed(2) + " s"
export const money = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 6 })
const values = [
  { key: "duration", format: seconds },
  { key: "cost", format: money },
  { key: "tokens", format: number },
] as const

export function Trends({ rows, choose, locale }: Choose & { rows: Trace[] }) {
  const copy = compareCopy[locale]
  const [open, toggle] = useState(false)
  const [metric, select] = useState("duration")
  const field = values.find((v) => v.key === metric)!
  const ordered = [...rows].reverse()
  return (
    <Dialog
      className="lf-surface lf-trends"
      title={copy.metricsTitle}
      closeLabel={copy.close}
      description={copy.metricsHelp}
      open={open}
      onOpenChange={toggle}
      trigger={
        <Button
          size="sm"
          variant="ghost"
          className="lf-metrics-trigger"
          aria-label={copy.metrics}
          title={copy.metrics}
          disabled={!rows.length}
        >
          <ChartColumn size={16} />
          <span>{copy.metrics}</span>
        </Button>
      }
    >
      <Segmented
        aria-label={copy.measure}
        value={metric}
        onValueChange={select}
        options={values.map((v) => ({ value: v.key, label: copy[v.key] }))}
      />
      <BarChart
        label={copy.byTime(copy[field.key])}
        labels={copy.chart}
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
  locale,
}: Localized & {
  trace: Trace
  saved?: Score
  save: (id: string, rating: Rating, note: string) => void
}) {
  const [open, toggle] = useState(false)
  const copy = compareCopy[locale]
  const [rating, setRating] = useState<Rating>()
  const [note, write] = useState("")
  return (
    <Dialog
      className="lf-surface"
      title={copy.evaluateTitle}
      closeLabel={copy.close}
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setRating(saved?.rating)
          write(saved?.note ?? "")
        }
        toggle(next)
      }}
      trigger={
        <Button className="lf-primary" size="sm" aria-label={copy.evaluate}>
          <Star size={15} fill={saved ? "currentColor" : "none"} />
          {copy.evaluate}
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
        aria-label={copy.quality}
        value={rating ?? ""}
        onValueChange={(value) => setRating(value === "Good" ? "Good" : "Poor")}
        options={[
          { value: "Good", label: copy.Good },
          { value: "Poor", label: copy.Poor },
        ]}
      />
      <label className="lf-note">
        {copy.note}
        <Textarea
          maxLength={600}
          placeholder={copy.noteHint}
          value={note}
          onChange={(event) => write(event.target.value)}
        />
      </label>
      <div className="lf-row lf-right">
        <Button variant="secondary" onClick={() => toggle(false)}>
          {copy.cancel}
        </Button>
        <Button
          disabled={!rating}
          onClick={() => {
            if (rating) save(trace.id, rating, note.trim())
            toggle(false)
          }}
        >
          {copy.save}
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
function Comparison({ a, b, scores, locale }: Localized & { a: Trace; b: Trace; scores: Scores }) {
  const calls = a.spans.filter((call) => call.kind === "Model" || call.kind === "Tool")
  const copy = compareCopy[locale]
  return (
    <>
      <div className="lf-deltas">
        {values.map(({ key, format }) => (
          <div key={key}>
            <small>{copy[key]}</small>
            <strong>{format(a[key])}</strong>
            <Delta value={a[key] - b[key]} format={format} />
            <small>
              {copy.versus} {format(b[key])}
            </small>
          </div>
        ))}
      </div>
      <div className="lf-answers">
        {[a, b].map((trace, i) => (
          <article key={trace.id} className="lf-output">
            <small>
              {i === 0 ? copy.current : copy.baseline} · {trace.id} · {copy[trace.status]}
            </small>
            <p>{trace.spans[0].output}</p>
            {scores[trace.id] && (
              <p>
                <strong>{copy[scores[trace.id].rating]}</strong> {scores[trace.id].note}
              </p>
            )}
          </article>
        ))}
      </div>
      <table className="lf-breakdown">
        <caption>{copy.differences(calls.length)}</caption>
        <thead>
          <tr>
            <th>{copy.observation}</th>
            <th>{copy.duration}</th>
            <th>{copy.cost}</th>
          </tr>
        </thead>
        <tbody>
          {calls.map((call) => {
            const other = b.spans.find((s) => s.id === call.id)!
            return (
              <tr key={call.id}>
                <th>
                  {call.name}
                  {call.name !== other.name && (
                    <small>
                      {" "}
                      {copy.versus} {other.name}
                    </small>
                  )}
                  {call.model && (
                    <small>
                      {call.model} {copy.versus} {other.model}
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
export function Compare({
  trace,
  choose,
  scores,
  traces,
  locale,
}: Choose & { trace: Trace; scores: Scores; traces: Trace[] }) {
  const copy = compareCopy[locale]
  const [open, toggle] = useState(false)
  const [id, setId] = useState("")
  const candidates = traces.filter((t) => t.id !== trace.id)
  const baseline =
    candidates.find((t) => t.id === id) ?? candidates.find((t) => t.name === trace.name) ?? candidates[0]
  if (!baseline)
    return (
      <Button variant="secondary" size="sm" aria-label={copy.compare} disabled>
        <GitCompare size={16} />
        <span>{copy.compare}</span>
      </Button>
    )
  return (
    <Dialog
      className="lf-surface lf-compare"
      title={copy.compareTitle}
      closeLabel={copy.close}
      open={open}
      onOpenChange={(next) => {
        if (next) setId("")
        toggle(next)
      }}
      trigger={
        <Button variant="secondary" size="sm" title={copy.compare} aria-label={copy.compare}>
          <GitCompare size={16} />
          <span>{copy.compare}</span>
        </Button>
      }
      footer={
        <>
          <Button variant="secondary" onClick={() => toggle(false)}>
            {copy.closeComparison}
          </Button>
          <Button
            onClick={() => {
              toggle(false)
              choose(baseline.id)
            }}
          >
            {copy.openBaseline}
          </Button>
        </>
      }
    >
      <div className="lf-comparison-body" role="region" aria-label={copy.compareTitle} tabIndex={0}>
        <strong>
          {trace.name} · {trace.id}
        </strong>
        <div className="lf-baseline">
          <small>{copy.baseline}</small>
          <Select
            aria-label={copy.baseline}
            options={candidates.map((t) => ({ value: t.id, label: t.name + " · " + t.id }))}
            value={baseline.id}
            onValueChange={setId}
          />
        </div>
        <Comparison a={trace} b={baseline} scores={scores} locale={locale} />
      </div>
    </Dialog>
  )
}
