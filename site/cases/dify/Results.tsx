import { useState, type RefObject } from "react"
import { AdaptiveHeight, Button, Drawer, EmptyState } from "@limo-ui/react"
import { ArrowRight, ChevronRight, FileText, GitCompareArrows, ListOrdered, Search } from "lucide-react"
import { compare, highlight, type Hit, type Run } from "./indexing"
import type { Control } from "./workspace"
import type { Words } from "./words"

function Marker({ hit }: { hit: Hit }) {
  return (
    <p className="pf-snippet">
      {highlight(hit).map((part, i) =>
        part.active ? (
          <mark key={i} data-related={part.synonym}>
            {part.text}
          </mark>
        ) : (
          part.text
        ),
      )}
    </p>
  )
}
function Score({ hit }: { hit: Hit }) {
  return (
    <span className="pf-score">
      <span aria-hidden>
        <i style={{ width: hit.score + "%" }} />
      </span>
      {hit.score}%
    </span>
  )
}
type Inspect = { hit: Hit; run: Run }
function Cards({
  run,
  t,
  inspect,
  retry,
}: {
  run: Run
  t: Words
  inspect: (data: Inspect) => void
  retry?: () => void
}) {
  if (!run.hits.length)
    return (
      <EmptyState
        title={t.none}
        description={run.total ? t.below : t.emptyHint}
        action={
          run.total && retry ? (
            <Button size="sm" onClick={retry}>
              {t.relax}
            </Button>
          ) : null
        }
      />
    )
  return (
    <>
      {run.hits.map((hit, i) => (
        <article key={hit.doc.id + "-" + hit.index} className="pf-hit">
          <div className="pf-row">
            <span className="pf-num">#{i + 1}</span>
            <span className="pf-doc">
              <FileText size={15} />
              {hit.doc.name}
            </span>
            <Score hit={hit} />
          </div>
          <Marker hit={hit} />
          <div className="pf-row pf-hit-meta">
            <small>
              {t.part} {String(hit.index + 1).padStart(2, "0")} · {hit.chunk.end - hit.chunk.start}{" "}
              {t.characters}
            </small>
            <Button
              variant="ghost"
              size="sm"
              aria-label={t.why + " · " + t.inspect + " " + (i + 1)}
              onClick={() => inspect({ hit, run })}
            >
              {t.why}
              <ChevronRight size={14} />
            </Button>
          </div>
        </article>
      ))}
    </>
  )
}
function Breakdown({ t, hit, run, view }: { t: Words; hit: Hit; run: Run; view: () => void }) {
  const groups = [
    [t.direct, hit.exact.join(" · ")],
    [t.related, hit.related.map(({ from, to }) => from + " → " + to).join(" · ")],
    [t.missing, hit.missing.join(" · ")],
  ]
  return (
    <div className="pf-breakdown">
      <div className="pf-row">
        <span className="pf-doc">
          <FileText size={15} />
          {hit.doc.name} · v{hit.doc.revision}
        </span>
        <Score hit={hit} />
      </div>
      <Marker hit={hit} />
      <dl>
        {groups.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || t.empty}</dd>
          </div>
        ))}
      </dl>
      <code>
        ({hit.exact.length} × 100 + {hit.related.length} × {run.options.hybrid ? run.options.weight : 0}) ÷{" "}
        {run.keys.length} ≈ {hit.score}%
      </code>
      <p>{t.formula}</p>
      <h3>{t.filters}</h3>
      <dl className="pf-stage">
        {[
          [t.candidates, run.total],
          [t.qualified, run.qualified],
          [t.returned, run.hits.length],
        ].map(([label, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>
      <h3>{t.source}</h3>
      {hit.doc.chunks.slice(Math.max(0, hit.index - 1), hit.index + 2).map((chunk) => (
        <div key={chunk.start} className="pf-source" data-target={chunk === hit.chunk}>
          <small>
            {chunk.start + 1}–{chunk.end}
          </small>
          {chunk.text}
        </div>
      ))}
      <Button variant="secondary" onClick={view}>
        {t.viewDoc}
        <ArrowRight size={15} />
      </Button>
    </div>
  )
}
function Param({ run, t }: { run: Run; t: Words }) {
  const o = run.options
  return (
    <span>
      #{run.id} · {o.hybrid ? t.hybrid + " " + o.weight + "%" : t.keyword} · K {o.limit} · ≥&nbsp;
      {o.threshold}%
    </span>
  )
}
function Comparison({
  prior,
  run,
  t,
  inspect,
}: {
  prior?: Run
  run: Run
  t: Words
  inspect: (data: Inspect) => void
}) {
  if (!prior) return <EmptyState title={t.comparison} description={t.changeHint} />
  const rows = compare(prior, run)
  return (
    <div className="pf-comparison">
      <h3>{t.comparison}</h3>
      <div className="pf-pair">
        {[prior, run].map((r) => (
          <div key={r.id}>
            <small>{r === run ? t.current : t.baseline}</small>
            <Param run={r} t={t} />
          </div>
        ))}
      </div>
      {!rows.length && <p>{t.noDiff}</p>}
      {rows.map(({ before, after, kind }, i) => {
        const match = (after ?? before)!
        const delta = before && after ? after.score - before.score : 0
        return (
          <article key={i} className="pf-hit">
            <div className="pf-row">
              <strong>{match.doc.name}</strong>
              <span className="pf-delta" data-kind={kind}>
                {delta ? (delta > 0 ? "+" : "") + delta + " " + t.points : t[kind]}
              </span>
            </div>
            <div className="pf-pair">
              {[before, after].map((h, j) =>
                h ? (
                  <div key={j}>
                    <small>
                      #{(j ? run : prior).hits.indexOf(h) + 1} · v{h.doc.revision} · {t.part} {h.index + 1}
                    </small>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={
                        t.inspectLabel +
                        " " +
                        (i + 1) +
                        " " +
                        (j ? t.current : t.baseline) +
                        " · " +
                        h.score +
                        "%"
                      }
                      onClick={() => inspect({ hit: h, run: j ? run : prior })}
                    >
                      {h.score}%<ChevronRight size={14} />
                    </Button>
                  </div>
                ) : (
                  <div key={j}>—</div>
                ),
              )}
            </div>
            <Marker hit={match} />
          </article>
        )
      })}
    </div>
  )
}
export function Results({ state, t, dispatch, focus }: Control & { focus: RefObject<HTMLElement | null> }) {
  const [info, inspect] = useState<Inspect | null>(null)
  const run = state.runs.find((r) => r.id === state.current)!
  const prior = state.runs.find((r) => r.id < run.id && r.query === run.query)
  const stale =
    run.query !== state.query.trim() || JSON.stringify(run.options) !== JSON.stringify(state.options)
  return (
    <section tabIndex={-1} ref={focus} className="pf-output" aria-label={t.results}>
      <div className="pf-row pf-title">
        <ListOrdered size={19} />
        <h2>{state.comparison ? t.compareTitle : t.results}</h2>
        {!state.comparison && <b>{run.hits.length}</b>}
        <Button
          size="sm"
          variant="secondary"
          aria-pressed={state.comparison}
          onClick={() => dispatch({ type: "compare", value: !state.comparison })}
        >
          <GitCompareArrows size={15} />
          {state.comparison ? t.backResults : t.compare}
        </Button>
      </div>
      <div className="pf-summary">
        <Search size={14} />
        <strong>{run.query}</strong>
        <Param run={run} t={t} />
      </div>
      <AdaptiveHeight>
        {state.corpus !== t && <p className="pf-notice">{t.sourceHint}</p>}
        {run.docs !== state.docs && (
          <p role="status" className="pf-notice">
            {t.changed}
          </p>
        )}
        {stale && (
          <p role="status" className="pf-notice">
            {t.stale}
          </p>
        )}
        {state.comparison ? (
          <Comparison {...{ prior, t, run, inspect }} />
        ) : (
          <Cards
            {...{ t, run, inspect }}
            retry={
              stale || run.docs !== state.docs
                ? undefined
                : () => dispatch({ type: "test", options: { ...run.options, threshold: 0 } })
            }
          />
        )}
      </AdaptiveHeight>
      <Drawer
        className="pf-drawer"
        title={t.why}
        open={!!info}
        onOpenChange={(open) => {
          if (!open) inspect(null)
        }}
      >
        {info && (
          <Breakdown
            {...info}
            t={t}
            view={() => {
              dispatch({ type: "open", id: info.hit.doc.id })
              inspect(null)
            }}
          />
        )}
      </Drawer>
    </section>
  )
}
