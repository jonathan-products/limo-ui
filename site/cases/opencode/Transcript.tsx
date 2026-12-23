import { AdaptiveHeight, Button, DiffViewer, ToolApproval } from "@limo-ui/react"
import {
  Check,
  CircleAlert,
  FileText,
  GitFork,
  ListFilter,
  PencilLine,
  RotateCw,
  Search,
  SquareTerminal,
  Terminal,
} from "lucide-react"
import { type RefObject, useLayoutEffect, useRef } from "react"
import { promptText, status, type Copy } from "./copy"
import { code, file, revision, type Run, type Turn, type Tool } from "./session"
import type { Controls } from "./Panels"

const phases = ["read", "search", "ask", "test"]
const entries = [
  { tool: "read", Icon: FileText, detail: file },
  { tool: "search", Icon: Search, detail: "score · rank.test.ts" },
  { tool: "edit", Icon: PencilLine, detail: file },
  { tool: "test", Icon: SquareTerminal, detail: "test rank" },
] as const
function Steps({ r, t }: { r: Run | Turn; t: Copy }) {
  const stage =
    "file" in r
      ? (r.stoppedAt ?? (r.phase === "planned" || r.phase === "denied" ? "search" : "test"))
      : r.phase
  const pending = !("file" in r)
  const count =
    phases.indexOf(stage) +
    (stage === "ask" || (pending && r.blocked) || ("stoppedAt" in r && r.stoppedAt) ? 0 : 1)
  return (
    <div className="sb-steps">
      {entries.slice(0, count).map(({ tool, Icon, detail }, i) => {
        const failed = tool === "test" && r.phase === "failed"
        const active = pending && i === count - 1 && stage !== "ask" && !r.blocked
        return (
          <div key={tool} className="sb-line">
            <Icon size={14} />
            <span>{t[tool]}</span>
            <code>{detail}</code>
            {failed ? (
              <span className="sb-error">
                <CircleAlert size={14} />
                1/2
              </span>
            ) : active ? (
              <span>{r.paused ? t.paused : t.running}</span>
            ) : (
              <span className="sb-ok">
                {tool === "test" && "2/2"}
                <Check size={14} />
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
function answer(r: Turn, t: Copy) {
  if (r.phase === "planned" && r.file !== "base") return r.file === "Swift" ? t.partial : t.verified
  if (r.stoppedAt === "test") return t.kept
  return t[r.phase]
}
type Props = Controls & {
  branch: (index: number) => void
  suggest: (build: boolean) => void
  focus: RefObject<HTMLTextAreaElement | null>
}
function Active({ s, t, act, focus }: Props) {
  const r = s.active!
  if (r.blocked)
    return (
      <div className="sb-warning">
        <p>
          {t.blocked} · {t[r.blocked as Tool]}
        </p>
        <Button size="sm" onClick={() => act({ type: "enable" })}>
          {t.enable}
        </Button>
      </div>
    )
  if (r.phase !== "ask") return null
  return (
    <ToolApproval
      request={{
        id: r.id,
        tool: t.edit + " · " + file,
        summary: t.approval,
        risk: "medium",
        details: <DiffViewer label={t.proposal} before={code[revision(s)]} after={code[r.model]} />,
      }}
      onDecision={({ requestId, decision, signal }) => {
        if (!signal.aborted) {
          act({ type: decision, id: requestId })
          focus.current?.focus()
        }
      }}
    />
  )
}
function Entry({ r, index, controls }: { r: Turn | Run; index: number; controls: Props }) {
  const { t, s, branch, suggest, act } = controls
  const last = !s.active && index === s.turns.length
  return (
    <article className="sb-entry">
      <div className="sb-question">
        <Terminal size={16} aria-label={t.you} />
        <span>{promptText(r.prompt, t)}</span>
      </div>
      <div className="sb-line sb-agent">
        <i />
        {t[r.mode]}
        <span>{r.model}</span>
        {"file" in r && (
          <Button
            variant="ghost"
            size="sm"
            aria-label={t.forkAt + " " + index}
            onClick={() => branch(index)}
          >
            <GitFork size={14} />
            {t.fork}
          </Button>
        )}
      </div>
      <Steps r={r} t={t} />
      {"file" in r ? (
        <>
          <p>{answer(r, t)}</p>
          {last && r.phase === "failed" && (
            <Button size="sm" onClick={() => act({ type: "fix" })}>
              <RotateCw size={14} />
              {t.fix}
            </Button>
          )}
          {last && r.phase === "planned" && r.file !== "Atlas" && (
            <Button size="sm" variant="secondary" onClick={() => suggest(true)}>
              {t.apply}
            </Button>
          )}
        </>
      ) : (
        <Active {...controls} />
      )}
    </article>
  )
}
export function Transcript(props: Props) {
  const { s, t, suggest } = props
  const list = useRef<HTMLDivElement>(null)
  const tail = useRef(true)
  useLayoutEffect(() => {
    const node = list.current!
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => {
            if (tail.current) node.scrollTop = node.scrollHeight
          })
    observer?.observe(node.firstElementChild!)
    return () => observer?.disconnect()
  }, [])
  useLayoutEffect(() => {
    const node = list.current!
    tail.current = true
    node.scrollTop = node.scrollHeight
  }, [s.id, s.active?.id, s.turns.length])
  return (
    <div
      className="sb-log"
      ref={list}
      role="region"
      aria-label={t.history}
      tabIndex={0}
      onScroll={(e) => {
        const el = e.currentTarget
        tail.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 30
      }}
    >
      <div className="sb-transcript">
        {!s.turns.length && !s.active && (
          <div className="sb-empty">
            <ListFilter size={28} />
            <h3>{t.empty}</h3>
            <p>{t.intro}</p>
            <Button size="sm" variant="secondary" onClick={() => suggest(false)}>
              {t.suggest}
            </Button>
          </div>
        )}
        {s.turns.map((turn, index) => (
          <Entry key={turn.id} r={turn} index={index + 1} controls={props} />
        ))}
        <AdaptiveHeight>
          {s.active && <Entry key={s.active.id} r={s.active} index={s.turns.length + 1} controls={props} />}
        </AdaptiveHeight>
        <span className="limo-visually-hidden" role="status">
          {status(s, t)}
        </span>
      </div>
    </div>
  )
}
