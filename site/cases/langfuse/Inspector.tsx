import { copy, type Copy } from "./copy"
import { useLayoutEffect, useRef, useState } from "react"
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
import { localizedTraces } from "./scenarios"
import { money, number, seconds, type Score } from "./Compare"

const icons = { Agent: Bot, Model: Cpu, Tool: Wrench, Span: Boxes }
function ObservationBody({ t, call }: { t: Copy; call: Observation }) {
  const Icon = icons[call.kind]
  return (
    <div className="lf-call">
      <div className="lf-row lf-call-title">
        <Icon size={17} />
        <h3>{call.name}</h3>
        <span className="lf-right">{t[call.kind]}</span>
      </div>
      <div className="lf-facts">
        <span>{number(call.duration)} ms</span>
        <span>
          {t.start} +{number(call.start)} ms
        </span>
        {call.model && (
          <>
            <span>{call.model}</span>
            <span>{money(call.cost)}</span>
            <span>
              {number(call.inputTokens)} {t.inUnit}
            </span>
            <span>
              {number(call.outputTokens)} {t.outUnit}
            </span>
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
        const label = t[key]
        const value = call[key]
        return value.startsWith("{") || value.startsWith("[") ? (
          <CodeBlock
            key={key}
            filename={label}
            language={label + " JSON"}
            code={value}
            labels={{ ...t.code, code: label + t.codeSuffix }}
            copyLabel={key === "input" ? t.copyInput : t.copyOutput}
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

function timelineKeywords(traceId: string, spanId: string) {
  return (["en", "zh-CN"] as const).flatMap((locale) => {
    const row = localizedTraces(locale).find((trace) => trace.id === traceId)
    const span = row?.spans.find((item) => item.id === spanId)
    if (!span) return []
    const status = copy[locale].timeline.status[span.error ? "error" : "complete"]
    return [span.name + " " + status]
  })
}

function Timeline({ t, trace, choose }: { t: Copy; trace: Trace; choose: (id: string) => void }) {
  const [open, toggle] = useState(false)
  const inspect = useRef<HTMLButtonElement>(null)
  return (
    <Dialog
      open={open}
      onOpenChange={toggle}
      className="lf-surface lf-timeline"
      title={t.timelineTitle}
      closeLabel={t.close}
      description={trace.name + " · " + trace.id + " · " + t.timelineHint}
      trigger={
        <Button size="sm" variant="secondary">
          <ChartGantt size={16} />
          {t.timelineAction}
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
          title={t.order}
          labels={t.timeline}
          spans={trace.spans.map((s) => ({
            id: s.id,
            parentId: s.parentId,
            name: s.name,
            keywords: timelineKeywords(trace.id, s.id),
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
                  {t.openCall}
                </Button>
              </div>
            ),
          }))}
        />
      </div>
    </Dialog>
  )
}
function branches(trace: Trace, t: Copy, parent?: string): TreeViewItem[] {
  return trace.spans
    .filter((s) => s.parentId === parent)
    .map((s) => {
      const Icon = s.error ? CircleAlert : icons[s.kind]
      return {
        id: s.id,
        label: s.name,
        description: t[s.kind] + " · " + s.duration + " ms",
        icon: <Icon size={15} data-kind={s.error ? "Error" : s.kind} />,
        children: branches(trace, t, s.id),
      }
    })
}
function Heading({ t, trace, evaluation }: { t: Copy; trace: Trace; evaluation?: Score }) {
  const Status = trace.status === "Success" ? CheckCircle2 : CircleAlert
  return (
    <div className="lf-heading">
      <div className="lf-row">
        <h2>{trace.name}</h2>
        <span className="lf-status" data-status={trace.status}>
          <Status size={13} />
          {t[trace.status]}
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
          {number(trace.tokens)} {t.tokenUnit}
        </span>
      </div>
      {evaluation && (
        <p className="lf-mark">
          <strong>{t[evaluation.rating]}</strong>
          {evaluation.note && " · " + evaluation.note}
        </p>
      )}
    </div>
  )
}
function Timing({
  t,
  trace,
  id,
  choose,
}: {
  t: Copy
  trace: Trace
  id: string
  choose: (id: string) => void
}) {
  const [hover, setHover] = useState<HTMLElement | null>(null)
  const [focus, setFocus] = useState<HTMLElement | null>(null)
  const [hint, setHint] = useState("")
  // The graph updates the same button's title when the host switches languages.
  useLayoutEffect(() => {
    setHint(hover?.title || focus?.title || "")
  }, [hover, focus, trace])
  return (
    <div
      className="lf-scope"
      onFocus={(event) => setFocus(event.target)}
      onBlur={() => setFocus(null)}
      onPointerOver={(event) => {
        if (event.pointerType === "mouse")
          setHover(event.target instanceof HTMLElement ? event.target : null)
      }}
      onPointerLeave={() => setHover(null)}
    >
      <div className="lf-row lf-scope-head">
        <h3>{t.graph}</h3>
        <div className="lf-row lf-right">
          <span aria-hidden className="lf-hover">
            {hint}
          </span>
          <Timeline t={t} trace={trace} choose={choose} />
        </div>
      </div>
      <div className="lf-axis" aria-hidden>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <span key={f}>{seconds(f * trace.duration)}</span>
        ))}
      </div>
      <TraceFlameGraph
        label={t.observation}
        labels={t.flame}
        spans={flame(trace, t.Error)}
        selectedId={id}
        onSelect={choose}
      />
    </div>
  )
}
export function Inspector({ t, trace, evaluation }: { t: Copy; trace: Trace; evaluation?: Score }) {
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
      <Heading t={t} trace={trace} evaluation={evaluation} />
      <Timing t={t} trace={trace} id={active.id} choose={choose} />
      <div className="lf-observations">
        <div className="lf-row lf-bar">
          <h3>
            <Network size={16} />
            {t.observations} <small>{trace.spans.length}</small>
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
                {t.inspectError}
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              aria-pressed={id === expensive.id}
              onClick={() => choose(expensive.id)}
            >
              <Coins size={14} />
              {t.highest}
            </Button>
          </div>
        </div>
        <div className="lf-panes">
          <TreeView
            label={t.observations}
            items={branches(trace, t)}
            expandedIds={expanded}
            onExpandedChange={expand}
            selectedId={id}
            onSelectedChange={choose}
          />
          <Select
            className="lf-call-picker"
            aria-label={t.observation}
            value={id}
            onValueChange={choose}
            options={trace.spans.map((s) => ({ value: s.id, label: s.name + " · " + s.duration + " ms" }))}
          />
          <section className="lf-evidence" aria-label={t.details}>
            <AdaptiveHeight>
              <ObservationBody t={t} call={active} />
            </AdaptiveHeight>
          </section>
        </div>
      </div>
    </div>
  )
}
