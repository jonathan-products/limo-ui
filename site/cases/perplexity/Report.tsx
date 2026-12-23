import {
  AdaptiveHeight,
  Button,
  CitationClaim,
  InlineCitation,
  ResearchProgress,
  Segmented,
} from "@limo-ui/react"
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Feather,
  Leaf,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SearchX,
} from "lucide-react"
import { useLayoutEffect, useRef } from "react"
import { pending, questions, stages, type Document, type Turn } from "./desk"
import type { Preview } from "./Sources"

interface Props {
  turn: Turn
  change: (settings: Pick<Turn, "expanded" | "perSeat">) => void
  link: (source: string, trigger: HTMLButtonElement) => void
  active: string | null
  preview: Preview
  inspect: (trigger: HTMLButtonElement) => void
  pause: () => void
  canRetry: boolean
  hasDraft: boolean
  retry: () => void
  edit: () => void
  follow?: (question: string) => void
}
const icons: Record<string, typeof Layers> = { Nori: Layers, Moss: Leaf, Kite: Feather }
const prices = [
  { value: "team", label: "8 seats" },
  { value: "single", label: "Per seat" },
]
function Comparison({
  docs,
  cite,
  perSeat,
}: {
  docs: Document[]
  cite: (doc: Document) => React.ReactNode
  perSeat?: boolean
}) {
  return (
    <div className="quarry-grid">
      <table aria-label="Tool comparison">
        <thead>
          <tr>
            <th>Tool</th>
            <th>Cost / mo</th>
            <th>
              Time saved <small>/ wk</small>
            </th>
            <th>Votes</th>
          </tr>
        </thead>
        <tbody>
          {docs.map((doc) => {
            const tool = doc.tool!
            const Icon = icons[tool.name] ?? Layers
            return (
              <tr key={doc.id}>
                <th scope="row">
                  <span className="quarry-line">
                    <i data-tool={tool.name}>
                      <Icon size={15} />
                    </i>
                    {tool.name}
                    {cite(doc)}
                  </span>
                </th>
                <td>${tool.fee * (perSeat ? 1 : 8)}</td>
                <td>{tool.minutes} min</td>
                <td>
                  <span className="quarry-votes">
                    <span aria-hidden="true">
                      <i style={{ width: (100 * tool.votes) / 8 + "%" }} />
                    </span>
                    {tool.votes}/8
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
function Findings({
  turn,
  active,
  preview,
  change,
  link,
}: Pick<Props, "turn" | "active" | "preview" | "change" | "link">) {
  const { documents, topic } = turn
  const logs = documents.filter((d) => d.tool)
  const budget = documents.find((d) => d.id === "budget")
  const policy = documents.find((d) => d.id === "policy")
  const byPrice = topic === "cost" || topic === "budget"
  const lead = [...logs].sort((a, b) => {
    if (byPrice) return a.tool!.fee - b.tool!.fee
    if (topic === "time") return b.tool!.minutes - a.tool!.minutes
    return b.tool!.votes - a.tool!.votes
  })[0]
  function cite(doc: Document) {
    return (
      <span
        data-record={doc.id}
        onClick={(event) => {
          const trigger = event.currentTarget.querySelector("button")
          if (trigger?.contains(event.target as Node)) link(doc.id, trigger)
        }}
      >
        <InlineCitation
          className={active === doc.id ? "quarry-linked" : undefined}
          source={doc}
          index={documents.indexOf(doc) + 1}
          onPreview={(_, trigger) => preview(doc, trigger)}
        />
      </span>
    )
  }
  return (
    <>
      {lead && (
        <p className="quarry-lead">
          <CitationClaim>
            {topic === "compare" && logs.length > 1 ? "Start with " : ""}
            <strong>{lead.tool!.name}</strong>
            {topic === "compare" && logs.length > 1 ? ". It" : ""}{" "}
            {byPrice
              ? `costs $${lead.tool!.fee} per seat, or $${lead.tool!.fee * 8} a month for eight`
              : `saved ${lead.tool!.minutes} minutes per designer per week on ${lead.tool!.use.toLowerCase()} (median). ${lead.tool!.votes} of 8 designers ranked it`}{" "}
            <span className="quarry-cited-tail">
              {byPrice ? "seats." : "first."} {cite(lead)}
            </span>
          </CitationClaim>
        </p>
      )}
      {logs.length > 0 && (
        <>
          <div className="quarry-line quarry-table-head">
            <h3>Pilot comparison</h3>
            <Segmented
              aria-label="Monthly cost basis"
              value={turn.perSeat ? "single" : "team"}
              options={prices}
              onValueChange={(value) => change({ perSeat: value === "single" })}
            />
          </div>
          <Comparison docs={logs} cite={cite} perSeat={turn.perSeat} />
          <p className="quarry-caption">
            {turn.perSeat ? "Monthly cost per seat." : "Monthly cost for eight seats."} Weekly savings are
            medians per designer.
          </p>
        </>
      )}
      {budget && (
        <>
          <h3>Budget & rollout</h3>
          <p>
            <CitationClaim>
              The team set a <strong>$160 monthly cap</strong> and a four-week review before expanding the{" "}
              <span className="quarry-cited-tail">pilot. {cite(budget)}</span>
            </CitationClaim>
          </p>
        </>
      )}
      {policy && (
        <>
          <h3>Data handling</h3>
          <p>
            <CitationClaim>
              Use synthetic briefs or public assets. Keep client files and identifiable interview
              transcripts out of the <span className="quarry-cited-tail">pilot. {cite(policy)}</span>
            </CitationClaim>
          </p>
        </>
      )}
    </>
  )
}

export function Report({
  turn,
  active,
  preview,
  inspect,
  pause,
  retry,
  edit,
  follow,
  canRetry,
  hasDraft,
  change,
  link,
}: Props) {
  const expanded = turn.expanded ?? false
  const summary = useRef<HTMLButtonElement>(null)
  const wasOnPause = useRef(false)
  const running = pending(turn)
  useLayoutEffect(() => {
    if (!running && wasOnPause.current && document.activeElement === document.body)
      summary.current?.focus({ preventScroll: true })
    if (!running) wasOnPause.current = false
  }, [running])
  const count = turn.step > 0 ? turn.documents.length : 0
  const failed = !running && !count
  const steps = stages.map((label, i) => ({
    id: String(i),
    label,
    status:
      failed && i === 0
        ? ("failed" as const)
        : failed
          ? ("queued" as const)
          : i < turn.step
            ? ("complete" as const)
            : i === turn.step && !turn.paused
              ? ("running" as const)
              : ("queued" as const),
    detail:
      i === 0
        ? turn.scope
        : i === 1 && count
          ? turn.documents.map((doc) => doc.title).join(" · ")
          : undefined,
  }))
  return (
    <article className="quarry-report">
      <h2 tabIndex={-1}>{turn.question}</h2>
      <div className="quarry-line quarry-meta">
        {running ? (
          <span role="status">{turn.paused ? "Research paused" : "Researching…"}</span>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            ref={summary}
            aria-expanded={expanded}
            onClick={() => change({ expanded: !expanded })}
          >
            {failed ? <SearchX size={15} /> : <Check size={15} />}
            {failed ? "Search details" : "Research complete"}
            <ChevronDown size={13} />
          </Button>
        )}
        {count > 0 && (
          <Button variant="ghost" size="sm" onClick={(e) => inspect(e.currentTarget)}>
            <BookOpen size={15} />
            {count} {count === 1 ? "source" : "sources"}
          </Button>
        )}
        {running && (
          <Button
            size="sm"
            variant={turn.paused ? "accent" : "secondary"}
            onFocus={() => {
              wasOnPause.current = true
            }}
            onBlur={() => {
              wasOnPause.current = false
            }}
            onClick={pause}
          >
            {turn.paused ? <Play size={13} /> : <Pause size={13} />}
            {turn.paused ? "Resume research" : "Stop research"}
          </Button>
        )}
      </div>
      <AdaptiveHeight>
        {(expanded || running) && <ResearchProgress label="Research steps" steps={steps} />}
        {running && turn.step === 2 && count > 0 && (
          <p className="quarry-early">
            <strong>From {turn.documents[0].title}</strong>
            <br />
            {turn.documents[0].excerpt}
          </p>
        )}
        {failed ? (
          <div className="quarry-missing" role="status">
            <SearchX size={23} />
            <h3>{turn.blocked ? "Outside this scope" : "No matching evidence"}</h3>
            <p>
              {turn.blocked
                ? "The matching records are in another collection."
                : "This fictional library covers AI tool pilots, costs and client data."}
            </p>
            <Button
              size="sm"
              variant="secondary"
              disabled={turn.blocked && !canRetry}
              onClick={turn.blocked ? retry : edit}
            >
              <RotateCcw size={14} />
              {turn.blocked ? "Search all sources" : hasDraft ? "Return to draft" : "Edit question"}
            </Button>
          </div>
        ) : (
          !running && <Findings change={change} link={link} turn={turn} active={active} preview={preview} />
        )}
      </AdaptiveHeight>
      {follow && !running && (
        <section className="quarry-related">
          <h3>
            <Compass size={17} />
            Related questions
          </h3>
          {questions
            .filter((q) => q !== turn.question)
            .slice(0, 3)
            .map((q) => (
              <button key={q} onClick={() => follow(q)}>
                {q}
                <ArrowUpRight size={16} />
              </button>
            ))}
        </section>
      )}
    </article>
  )
}
