import { useLayoutEffect, useMemo, useRef, useState } from "react"
import { DiffViewer, SuggestedEditReview } from "@limo-ui/react"
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  CircleX,
  FileDiff,
  FlaskConical,
  Sparkles,
} from "lucide-react"
import { apply, checks, location, reference, type Patch, type Check, type Docs, type Ref } from "./model"
import { ids, pending, type Session, type Intent } from "./session"
import "./review.css"
import type { Words } from "./copy"

type Panel = "checks" | "review" | "closed"
type Props = {
  s: Session
  c: Words
  runs: Docs[]
  panel: Panel
  show: (panel: Panel) => void
  onDecide: (id: string, decision: "accepted" | "rejected" | "pending") => void
  jump: (ref: Ref) => void
  quick: (intent: Intent) => void
}

function CheckRow({ row, c, jump }: { row: Check; c: Words; jump: Props["jump"] }) {
  const passed = row.actual === row.expected
  const Icon = passed ? CircleCheck : CircleX
  return (
    <button className="pc-review-row" type="button" data-passed={passed} onClick={() => jump(row.ref)}>
      <span className="pc-review-name">
        <Icon size={15} aria-hidden />
        <strong>{row.id === "month" ? c.rollover : c[row.id]}</strong>
        <span className="pc-review-outcome">
          {row.actual === "—" ? c.unknown : passed ? c.passes : c.fails}
        </span>
      </span>
      <span className="pc-review-values">
        <span>
          {c.expected} <code>{row.expected}</code>
        </span>
        <span>
          {c.actual} <code>{row.actual}</code>
        </span>
      </span>
      <span className="pc-review-link">
        {location(row.ref)}
        <ArrowUpRight size={13} aria-hidden />
      </span>
    </button>
  )
}

function Checks({
  s,
  c,
  rows,
  stale,
  jump,
  quick,
}: { rows: Check[]; stale: boolean } & Pick<Props, "s" | "c" | "jump" | "quick">) {
  const unknown = rows.some((row) => row.actual === "—")
  const next = rows.find((row) => row.actual !== row.expected)
  const action = next?.id === "month" ? "month" : !next && rows.length === 1 ? "tests" : null
  return (
    <>
      {stale && (
        <div className="pc-review-alert" role="status">
          {c.runAgain}
        </div>
      )}
      {unknown && (
        <div className="pc-review-alert" role="status">
          {c.unrecognized}
        </div>
      )}
      {rows.map((row) => (
        <CheckRow key={row.id} row={row} c={c} jump={jump} />
      ))}
      {!stale && !unknown && action && !pending(s) && (
        <button
          className="pc-review-next"
          type="button"
          aria-label={c.checks + " · " + c[action]}
          onClick={() => quick(action)}
        >
          <Sparkles size={13} aria-hidden />
          {c[action]}
        </button>
      )}
    </>
  )
}

function Hunk({
  patch,
  s,
  c,
  onDecide,
  jump,
}: { patch: Patch } & Pick<Props, "s" | "c" | "onDecide" | "jump">) {
  const host = useRef<HTMLDivElement>(null)
  const movingFocus = useRef(false)
  const decision = s.review?.decisions[patch.id]
  const text = decision === "accepted" ? patch.after : patch.before
  const ref = reference(s.docs, patch.file, patch.start, patch.start + text.length)
  useLayoutEffect(() => {
    if (!movingFocus.current) return
    movingFocus.current = false
    host.current?.querySelector<HTMLButtonElement>("button.limo-button")?.focus()
  }, [decision])
  const description = (
    <button type="button" className="pc-review-link" title={c.source} onClick={() => jump(ref)}>
      {location(ref)}
      <ArrowUpRight size={13} aria-hidden />
    </button>
  )
  return (
    <div ref={host}>
      <SuggestedEditReview
        label={location(ref)}
        edits={[{ ...patch, title: c[patch.title], description }]}
        decisions={s.review?.decisions}
        onDecisionChange={(id, value) => {
          movingFocus.current = true
          onDecide(id, value)
        }}
      />
    </div>
  )
}

function Comparison({ s, c }: { s: Session; c: Words }) {
  const review = s.review!
  const included = review.patches.filter((p) => review.decisions[p.id] !== "rejected")
  if (!included.length) return <p className="pc-review-note">{c.noDiff}</p>
  const file = included[0].file
  const proposed = included.sort((a, b) => b.start - a.start).reduce(apply, review.base)
  return <DiffViewer label={c.fullDiff} before={review.base[file]} after={proposed[file]} />
}

export function Review({ s, c, runs, panel, show, onDecide, jump, quick }: Props) {
  const [history, setHistory] = useState({ index: 0, count: 0 })
  const [preview, setPreview] = useState<Patch[] | undefined>()
  const full = !!s.review && preview === s.review.patches
  const index = history.count === runs.length ? history.index : runs.length - 1
  const run = runs[index] ?? s.docs
  const rows = useMemo(() => checks(run), [run])
  const viewport = useRef<HTMLDivElement>(null)
  const [position, go] = useState(0)
  function next() {
    const pane = viewport.current
    if (!pane?.children.length) return
    const i = (position + 1) % pane.children.length
    go(i)
    const card = pane.children[i]
    // Only scroll this pane. Scrolling every ancestor also moves the site toolbar.
    pane.scrollTop += card.getBoundingClientRect().top - pane.getBoundingClientRect().top - pane.clientTop
    card.querySelector<HTMLButtonElement>(".pc-review-link")?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    if (panel === "review" && viewport.current) {
      viewport.current.scrollTop = 0
      go(0)
    }
  }, [s.review?.patches, panel, full])
  const passed = rows.filter((row) => row.expected === row.actual).length
  const stale = ids.some((id) => s.docs[id] !== run[id])
  const expanded = panel !== "closed"
  const Chevron = expanded ? ChevronDown : ChevronUp
  return (
    <div className="pc-review">
      <div className="pc-review-head">
        <button type="button" aria-expanded={panel === "checks"} onClick={() => show("checks")}>
          <FlaskConical size={14} aria-hidden />
          {c.checks}{" "}
          <span data-pass={!stale && passed === rows.length} data-stale={stale}>
            {passed}/{rows.length}
          </span>
        </button>
        <button
          type="button"
          aria-label={c.advance + (pending(s) ? " " + pending(s) : "") + " · " + c.review}
          aria-expanded={panel === "review"}
          onClick={() => show("review")}
        >
          <FileDiff size={14} aria-hidden />
          {c.advance}
          {pending(s) > 0 && <span aria-hidden>{pending(s)}</span>}
        </button>
        <div className="pc-review-tools">
          {panel === "review" && !full && s.review && s.review.patches.length > 1 && (
            <button
              className="pc-review-jump"
              aria-label={c.next + " " + (position + 1) + "/" + s.review.patches.length}
              onClick={next}
            >
              {position + 1}/{s.review.patches.length}
              <ChevronDown size={12} />
            </button>
          )}
          {panel === "checks" && runs.length > 1 && (
            <select
              aria-label={c.history}
              value={index}
              onChange={(event) => setHistory({ index: Number(event.target.value), count: runs.length })}
            >
              {runs.map((_, i) => (
                <option key={i} value={i}>
                  #{i + 1}
                </option>
              ))}
            </select>
          )}
          {panel === "review" && s.review && (
            <button type="button" onClick={() => setPreview(full ? undefined : s.review?.patches)}>
              {full ? c.hunks : c.fullDiff}
            </button>
          )}
          <button
            type="button"
            aria-label={expanded ? c.collapse : c.more}
            onClick={() => show(expanded ? "closed" : pending(s) ? "review" : "checks")}
          >
            <Chevron size={16} aria-hidden />
          </button>
        </div>
      </div>
      {expanded && (
        <div
          ref={viewport}
          onScroll={(e) => {
            if (panel !== "review" || full) return
            const el = e.currentTarget
            const limit = el.scrollHeight - el.clientHeight
            if (limit <= 0) return
            // A short last change cannot reach the top. Allow fractional scroll offsets.
            if (el.scrollTop > 0 && limit - el.scrollTop <= 1) {
              go(el.children.length - 1)
              return
            }
            const start = el.getBoundingClientRect().top
            const first = [...el.children].findIndex((x) => x.getBoundingClientRect().bottom > start + 35)
            if (first >= 0) go(first)
          }}
          className="pc-review-scroll"
          key={panel === "checks" ? "run-" + index : full ? "full" : "hunks"}
        >
          {panel === "checks" ? (
            <Checks s={s} c={c} rows={rows} stale={stale} quick={quick} jump={jump} />
          ) : !s.review ? (
            <p className="pc-review-note">{c.none}</p>
          ) : full ? (
            <Comparison s={s} c={c} />
          ) : (
            s.review.patches.map((patch) => (
              <Hunk key={patch.id} patch={patch} s={s} c={c} jump={jump} onDecide={onDecide} />
            ))
          )}
        </div>
      )}
    </div>
  )
}
