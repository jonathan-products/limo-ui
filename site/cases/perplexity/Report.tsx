import { AdaptiveHeight, Button, CitationClaim, InlineCitation, ResearchProgress } from "@limo-ui/react"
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
import { useState } from "react"
import { pending, questions, stages, type Document, type Turn } from "./desk"
import type { Preview } from "./Sources"

interface Props {
  turn: Turn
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
const icons = [Layers, Leaf, Feather]
function Comparison({ docs, cite }: { docs: Document[]; cite: (doc: Document) => React.ReactNode }) {
  return (
    <div className="quarry-grid">
      <table aria-label="Tool comparison">
        <thead>
          <tr>
            <th>Tool</th>
            <th>8 seats / mo</th>
            <th>
              Time saved <small>/ wk</small>
            </th>
            <th>Votes</th>
          </tr>
        </thead>
        <tbody>
          {docs.map((doc) => {
            const tool = doc.tool!
            const Icon = icons[["Nori", "Moss", "Kite"].indexOf(tool.name)]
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
                <td>${tool.fee * 8}</td>
                <td>{tool.minutes} min</td>
                <td>{tool.votes}/8</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
function Findings({ turn, active, preview }: Pick<Props, "turn" | "active" | "preview">) {
  const { documents, topic } = turn
  const logs = documents.filter((d) => d.tool)
  const budget = documents.find((d) => d.id === "budget")
  const policy = documents.find((d) => d.id === "policy")
  const first = logs[0]
  const cheapest = [...logs].sort((a, b) => a.tool!.fee - b.tool!.fee)[0]
  const lead = topic === "cost" || topic === "budget" ? cheapest : first
  function cite(doc: Document) {
    return (
      <InlineCitation
        className={active === doc.id ? "quarry-linked" : undefined}
        source={doc}
        index={documents.indexOf(doc) + 1}
        onPreview={(_, trigger) => preview(doc, trigger)}
      />
    )
  }
  return (
    <>
      {lead && (
        <p className="quarry-lead">
          <CitationClaim>
            <strong>{lead.title.split(" ")[0]}</strong>{" "}
            {topic === "cost" || topic === "budget"
              ? `costs $${lead.tool!.fee} per seat, or $${lead.tool!.fee * 8} a month for eight seats.`
              : `saved each designer a median of ${lead.tool!.minutes} minutes a week on ${lead.tool!.use.toLowerCase()}. It was the first choice of ${lead.tool!.votes} of the eight designers.`}{" "}
            {cite(lead)}
          </CitationClaim>
        </p>
      )}
      {logs.length > 0 && (
        <>
          <h3>Pilot comparison</h3>
          <Comparison docs={logs} cite={cite} />
          <p className="quarry-caption">
            Monthly totals use eight seats. Time saved is the weekly median per designer.
          </p>
        </>
      )}
      {budget && (
        <>
          <h3>Budget & rollout</h3>
          <p>
            <CitationClaim>
              The team set a <strong>$160 monthly cap</strong> and a four-week review before expanding the
              pilot. {cite(budget)}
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
              transcripts out of the pilot. {cite(policy)}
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
}: Props) {
  const [expanded, setExpanded] = useState(false)
  const running = pending(turn)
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
          <Button variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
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
          <Button size="sm" variant="secondary" onClick={pause}>
            {turn.paused ? <Play size={13} /> : <Pause size={13} />}
            {turn.paused ? "Resume research" : "Stop research"}
          </Button>
        )}
      </div>
      <AdaptiveHeight>
        {(expanded || running) && <ResearchProgress label="Research steps" steps={steps} />}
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
          !running && <Findings turn={turn} active={active} preview={preview} />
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
