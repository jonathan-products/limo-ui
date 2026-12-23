import { useRef, useState } from "react"
import {
  AdaptiveHeight,
  Button,
  CodeBlock,
  Dialog,
  RunTrace,
  Select,
  TraceFlameGraph,
  TreeView,
  type TreeViewItem,
} from "@limo-ui/react"
import {
  Bot,
  Boxes,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Coins,
  Cpu,
  Layers,
  Network,
  Wrench,
  ChartGantt,
} from "lucide-react"
import { flame, type Trace, type Observation } from "./model"
import { money, number, seconds, type Score } from "./Compare"

const icons = { Agent: Bot, Model: Cpu, Tool: Wrench, Span: Boxes }
function ObservationBody({ call }: { call: Observation }) {
  const Icon = icons[call.kind]
  return (
    <div className="lf-call">
      <div className="lf-row lf-call-title">
        <Icon size={17} />
        <h3>{call.name}</h3>
        <span className="lf-right">{call.kind}</span>
      </div>
      <div className="lf-facts">
        <span>{number(call.duration)} ms</span>
        <span>Start +{number(call.start)} ms</span>
        {call.model && (
          <>
            <span>{call.model}</span>
            <span>{money(call.cost)}</span>
            <span>{number(call.inputTokens)} in</span>
            <span>{number(call.outputTokens)} out</span>
          </>
        )}
      </div>
      {call.error && (
        <div className="lf-failure">
          <CircleAlert size={16} />
          {call.error}
        </div>
      )}
      {(["input", "output"] as const).map((key) => {
        const label = key === "input" ? "Input" : "Output"
        const value = call[key]
        return value.startsWith("{") || value.startsWith("[") ? (
          <CodeBlock
            key={key}
            filename={label}
            language={label + " JSON"}
            code={value}
            copyLabel={"Copy " + key}
          />
        ) : (
          <div className="lf-text" key={key}>
            <strong>{label}</strong>
            <p>{value}</p>
          </div>
        )
      })}
    </div>
  )
}

function Timeline({ trace, choose }: { trace: Trace; choose: (id: string) => void }) {
  const [open, toggle] = useState(false)
  const inspect = useRef<HTMLButtonElement>(null)
  return (
    <Dialog
      open={open}
      onOpenChange={toggle}
      className="lf-surface lf-timeline"
      title="Observation timeline"
      description={trace.name + " · " + trace.id + " · Press Enter on a span to inspect it."}
      trigger={
        <Button size="sm" variant="secondary">
          <ChartGantt size={16} />
          Timeline
        </Button>
      }
    >
      <div
        onKeyDown={(event) => {
          if (
            event.key === "Enter" &&
            (event.target as Element).matches(".limo-trace-row[aria-pressed=true]")
          ) {
            event.preventDefault()
            inspect.current?.click()
          }
        }}
      >
        <RunTrace
          title="Execution order"
          spans={trace.spans.map((s) => ({
            id: s.id,
            parentId: s.parentId,
            name: s.name,
            status: s.error ? "error" : "complete",
            startMs: s.start,
            durationMs: s.duration,
            details: (
              <div className="lf-trace-output">
                <p>{s.error ?? s.output}</p>
                <Button
                  ref={inspect}
                  size="sm"
                  onClick={() => {
                    toggle(false)
                    choose(s.id)
                  }}
                >
                  Inspect observation
                </Button>
              </div>
            ),
          }))}
        />
      </div>
    </Dialog>
  )
}
function branches(trace: Trace, parent?: string): TreeViewItem[] {
  return trace.spans
    .filter((s) => s.parentId === parent)
    .map((s) => {
      const Icon = s.error ? CircleAlert : icons[s.kind]
      return {
        id: s.id,
        label: s.name,
        description: s.kind + " · " + s.duration + " ms",
        icon: <Icon size={15} data-kind={s.error ? "Error" : s.kind} />,
        children: branches(trace, s.id),
      }
    })
}
function Heading({ trace, evaluation }: { trace: Trace; evaluation?: Score }) {
  const Status = trace.status === "Success" ? CheckCircle2 : CircleAlert
  return (
    <div className="lf-heading">
      <div className="lf-row">
        <h2>{trace.name}</h2>
        <span className="lf-status" data-status={trace.status}>
          <Status size={13} />
          {trace.status}
        </span>
      </div>
      <div className="lf-meta lf-row">
        <code>{trace.id}</code>
        <time>{trace.time}</time>
        <span>
          <Clock3 />
          {seconds(trace.duration)}
        </span>
        <span>
          <Coins />
          {money(trace.cost)}
        </span>
        <span>
          <Layers />
          {number(trace.tokens)} tokens
        </span>
      </div>
      {evaluation && (
        <p className="lf-mark">
          <strong>{evaluation.rating}</strong>
          {evaluation.note && " · " + evaluation.note}
        </p>
      )}
    </div>
  )
}
function Timing({ trace, id, choose }: { trace: Trace; id: string; choose: (id: string) => void }) {
  const [hint, setHint] = useState("")
  const [focus, setFocus] = useState("")
  return (
    <div
      className="lf-scope"
      onFocus={(event) => setFocus(event.target.title)}
      onBlur={() => setFocus("")}
      onPointerOver={(event) => {
        if (event.pointerType === "mouse") setHint((event.target as HTMLElement).title ?? "")
      }}
      onPointerLeave={() => setHint("")}
    >
      <div className="lf-row lf-scope-head">
        <h3>Flame graph</h3>
        <div className="lf-row lf-right">
          <span aria-hidden className="lf-hover">
            {hint || focus}
          </span>
          <Timeline trace={trace} choose={choose} />
        </div>
      </div>
      <div className="lf-axis" aria-hidden>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <span key={f}>{seconds(f * trace.duration)}</span>
        ))}
      </div>
      <TraceFlameGraph label="Observation" spans={flame(trace)} selectedId={id} onSelect={choose} />
    </div>
  )
}
export function Inspector({ trace, evaluation }: { trace: Trace; evaluation?: Score }) {
  const error = trace.spans.find((s) => s.error)
  const expensive = trace.spans.reduce((best, s) => (s.cost > best.cost ? s : best))
  const [id, setId] = useState(error?.id ?? trace.spans[0].id)
  const [expanded, expand] = useState(trace.spans.map((s) => s.id))
  const active = trace.spans.find((s) => s.id === id)!
  function choose(next: string) {
    setId(next)
    const parents: string[] = []
    let item = trace.spans.find((s) => s.id === next)
    while (item?.parentId) {
      const parent = item.parentId
      parents.push(parent)
      item = trace.spans.find((s) => s.id === parent)
    }
    expand((prev) => [...new Set([...prev, ...parents])])
  }
  return (
    <div className="lf-detail">
      <Heading trace={trace} evaluation={evaluation} />
      <Timing trace={trace} id={active.id} choose={choose} />
      <div className="lf-observations">
        <div className="lf-row lf-bar">
          <h3>
            <Network size={16} />
            Observations <small>{trace.spans.length}</small>
          </h3>
          <div className="lf-row lf-right">
            {error && (
              <Button
                size="sm"
                variant="ghost"
                className="lf-red"
                aria-pressed={id === error.id}
                onClick={() => choose(error.id)}
              >
                <CircleAlert size={14} />
                Inspect error
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              aria-pressed={id === expensive.id}
              onClick={() => choose(expensive.id)}
            >
              <Coins size={14} />
              Highest cost
            </Button>
          </div>
        </div>
        <div className="lf-panes">
          <TreeView
            label="Observations"
            items={branches(trace)}
            expandedIds={expanded}
            onExpandedChange={expand}
            selectedId={id}
            onSelectedChange={choose}
          />
          <Select
            className="lf-call-picker"
            aria-label="Observation"
            value={id}
            onValueChange={choose}
            options={trace.spans.map((s) => ({ value: s.id, label: s.name + " · " + s.duration + " ms" }))}
          />
          <section className="lf-evidence" aria-label="Observation details">
            <AdaptiveHeight>
              <ObservationBody call={active} />
            </AdaptiveHeight>
          </section>
        </div>
      </div>
    </div>
  )
}
