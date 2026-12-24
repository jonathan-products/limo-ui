import { useId, useRef } from "react"
import {
  Tabs,
  Button,
  Accordion,
  LogExplorer,
  ErrorSummary,
  ActivityTimeline,
  type LogEntry,
} from "@limo-ui/react"
import { Braces, FileCode2, Fingerprint, Globe, Lightbulb, Tag, UserRound } from "lucide-react"
import { versions, type Sample, type Frame } from "./events"
import { scoped, signature, stamp, users } from "./telemetry"
import type { Desk } from "./Impact"
import type { Words } from "./words"

type Evidence = Desk & { event: Sample }
function Code({ frame, t, first }: { frame: Frame; t: Words; first: boolean }) {
  return (
    <pre className="fl-code" dir="ltr">
      {frame.lines.map((line, k) => (
        <code data-hit={k === 2} key={k}>
          <span>{frame.line - 2 + k}</span>
          <span>
            {k === 2
              ? line
              : line.split(/\b(const|if|await|return|throw|new)\b/).map((part, n) =>
                  n % 2 ? (
                    <span className="fl-keyword" key={n}>
                      {part}
                    </span>
                  ) : (
                    part
                  ),
                )}
          </span>
          {k === 2 && first && <em>{t.line}</em>}
        </code>
      ))}
    </pre>
  )
}
function Frames({ event, t, state, act }: Evidence) {
  const { issue, release } = event
  const id = useId()
  const frames = useRef<HTMLDivElement>(null)
  if (!state.maps[release])
    return (
      <div className="fl-missing">
        <ErrorSummary
          heading={t.missing + " · " + release}
          issues={[{ fieldId: id, message: t.repairHint }]}
        />
        <code>app.min.js:1:29301</code>
        <Button
          id={id}
          variant="secondary"
          size="sm"
          onClick={() => {
            act({ type: "repair", release })
            requestAnimationFrame(() => frames.current?.querySelector("button")?.focus())
          }}
        >
          {t.repair}
        </Button>
      </div>
    )
  return (
    <div>
      <div className="fl-row fl-section">
        <Braces size={16} />
        <h3>{t.frames}</h3>
        <b>{issue.frames.length}</b>
      </div>
      <Accordion
        aria-label={t.frames}
        ref={frames}
        key={issue.id}
        defaultValue={["0"]}
        headingLevel={4}
        multiple
        items={issue.frames.map((f, i) => ({
          value: String(i),
          label: (
            <span className="fl-frame">
              <FileCode2 size={15} />
              <strong>{f.fn}</strong>
              <span>
                {f.file}:{f.line}
              </span>
            </span>
          ),
          content: <Code frame={f} t={t} first={!i} />,
        }))}
      />
      <div className="fl-cause">
        <Lightbulb size={16} />
        <div>
          <strong>{t.finding}</strong>
          <p>{t[issue.cause]}</p>
        </div>
      </div>
    </div>
  )
}
function Trail({ event, t }: { event: Sample; t: Words }) {
  const { issue, time } = event
  const entries: LogEntry[] = [
    { id: "nav", time: stamp(time - 38100).slice(6), level: "info", message: t.nav + " · " + issue.route },
    {
      id: "ui",
      time: stamp(time - 9500).slice(6),
      level: "info",
      message: t.click + " · " + issue.frames[1].fn + "()",
    },
    {
      id: "req",
      time: stamp(time - 2200).slice(6),
      level: issue.request.endsWith("200") ? "info" : "warning",
      message: t.response + " · " + issue.request,
    },
    {
      id: "state",
      time: stamp(time - 1050).slice(6),
      level: "warning",
      message: t.state + " · " + issue.context,
    },
    {
      id: "fault",
      time: stamp(time).slice(6),
      level: "error",
      message: issue.type + " · " + issue.frames[0].fn + "()",
    },
  ]
  return (
    <LogExplorer
      key={event.id}
      label={t.log}
      entries={entries}
      renderMessage={(entry) => entries.find((e) => e.id === entry.id)!.message}
    />
  )
}
function Releases({ state, t, range, event, release, filterRelease }: Evidence) {
  const all = scoped(state.events, range, "all", state.clock).filter((e) => e.issue.id === event.issue.id)
  return (
    <div className="fl-versions">
      <h3>{t.breakdown}</h3>
      <p>{t.scope}</p>
      {versions.map((v) => {
        const data = all.filter((e) => e.release === v)
        return (
          <div key={v} className="fl-row">
            <Tag size={15} />
            <strong>{v}</strong>
            <span>
              {data.length} {t.events}
            </span>
            <span>
              {users(data)} {t.visitors}
            </span>
            <Button
              aria-label={v === release ? t.versions : t.inspect + " " + v}
              size="sm"
              variant={v === release ? "accent" : "secondary"}
              disabled={!data.length}
              aria-pressed={v === release}
              onClick={() => filterRelease(v === release ? "all" : v)}
            >
              {v === release ? t.versions : t.inspect}
            </Button>
          </div>
        )
      })}
    </div>
  )
}
function History({ state, t, event }: Evidence) {
  const record = state.records[event.issue.id]
  return (
    <div className="fl-history">
      <p>{t.info}</p>
      <ActivityTimeline
        label={t.activityTitle}
        items={record.history.map((entry) => ({
          id: String(entry.time),
          title: t[entry.action],
          details: entry.team ? t[entry.team] : entry.release,
          dateTime: new Date(entry.time).toISOString(),
          timeLabel: stamp(entry.time) + " UTC",
        }))}
      />
    </div>
  )
}
function Context({ event, t }: Evidence) {
  return (
    <aside className="fl-context" aria-label={t.context}>
      <h3>{t.context}</h3>
      <dl>
        {[
          [t.release, event.release],
          [t.browser, event.browser],
          [t.device, event.visitor],
          [t.page, event.issue.route],
          [t.observed, event.issue.context],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="fl-row">
        <Fingerprint size={16} />
        <h3>{t.fingerprint}</h3>
      </div>
      <code>{signature(event)}</code>
      <p>{t.grouping}</p>
    </aside>
  )
}
export function Investigation(props: Evidence) {
  const { t, event } = props
  return (
    <div className="fl-investigation">
      <div className="fl-body">
        <div className="fl-row fl-tags">
          <span>
            <Tag size={14} />
            {event.release}
          </span>
          <span>
            <Globe size={14} />
            {event.browser}
          </span>
          <span>
            <UserRound size={14} />
            {event.visitor}
          </span>
        </div>
        <Tabs
          aria-label={t.evidence}
          defaultValue="stack"
          items={[
            { value: "stack", label: t.stack, content: <Frames {...props} /> },
            { value: "trail", label: t.trail, content: <Trail {...props} /> },
            { value: "releases", label: t.compare, content: <Releases {...props} /> },
            { value: "history", label: t.activity, content: <History {...props} /> },
          ]}
        />
      </div>
      <Context {...props} />
    </div>
  )
}
