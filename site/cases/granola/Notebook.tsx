import { AdaptiveHeight, Button, Checkbox, RichTextEditor } from "@limo-ui/react"
import { BookOpen, CalendarDays, Check, ListChecks, RefreshCw, Sparkles, Undo2 } from "lucide-react"
import { useRef } from "react"
import { notes, people, stale, summary, times, type Session, type Item, type Dispatch } from "./model"
import type { Words } from "./words"
import { Edit } from "./Edit"
type Props = {
  w: Words
  s: Session
  send: Dispatch
  current?: number
  cite: (index: number, button: HTMLButtonElement) => void
}

function Source({ row, w, cite, current }: { row: Item } & Pick<Props, "w" | "cite" | "current">) {
  return (
    <button
      className="gn-source"
      data-stale={row.outdated || undefined}
      data-source={row.index}
      aria-current={row.index === current ? "location" : undefined}
      aria-description={row.outdated ? w.stale : undefined}
      aria-label={w.source + " " + row.time}
      title={row.outdated ? w.stale : w.source}
      onClick={(e) => cite(row.index, e.currentTarget)}
    >
      {row.time}
    </button>
  )
}
function Task({ row, w, send, cite, current }: { row: Item } & Props) {
  return (
    <li data-done={row.done || undefined}>
      <Checkbox
        checked={row.done}
        aria-label={row.text}
        onCheckedChange={() => send({ type: "toggle", index: row.index })}
      />
      <div>
        <span>{row.text}</span> <Source {...{ row, w, cite, current }} />
      </div>
      <div className="gn-assignment">
        {row.manual && (
          <Button
            size="sm"
            variant="ghost"
            iconOnly
            aria-label={w.restore + " " + row.time}
            title={w.restore}
            onClick={(e) => {
              e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".gn-edit")?.focus()
              send({ type: "reset", index: row.index })
            }}
          >
            <Undo2 size={14} />
          </Button>
        )}
        <Edit {...{ w, send }} index={row.index} owner={row.owner} time={row.time} text={row.text} />
      </div>
    </li>
  )
}
function Brief(props: Props) {
  const { w, s, send, cite } = props
  const heading = useRef<HTMLHeadingElement>(null)
  const rows = summary(s, w)
  const tasks = rows.filter((r) => r.task)
  const first = notes(s.id, s.report, w)
    .map((run) => run.text)
    .join("")
    .trim()
    .split("\n")[0]
  const out = stale(s)
  const ready = !!rows.length
  return (
    <section className="gn-brief" aria-label={w.summary}>
      <header>
        <h3 ref={heading} tabIndex={-1}>
          <Sparkles size={17} />
          {w.summary}
        </h3>
        <Button
          size="sm"
          className="gn-refresh"
          variant="secondary"
          disabled={!s.count || (ready && !out)}
          onClick={() => {
            heading.current?.focus()
            send({ type: "generate" })
          }}
        >
          {ready && !out ? (
            <>
              <Check size={14} />
              {w.updated}
            </>
          ) : (
            <>
              <RefreshCw size={14} />
              {ready ? w.refresh : w.generate}
            </>
          )}
        </Button>
      </header>
      <AdaptiveHeight>
        <span role="status" className="gn-stale">
          {ready && out ? w.stale : ""}
        </span>
        {!ready ? (
          <p className="gn-hint">{s.count ? w.noSummary : w.noLines}</p>
        ) : (
          <>
            {first && (
              <blockquote>
                <small>{w.fromNote}</small>
                {first}
              </blockquote>
            )}
            <h4>{w.highlights}</h4>
            <ul className="gn-highlights">
              {rows
                .filter((r) => !r.task)
                .map((row) => (
                  <li key={row.time}>
                    <span>{row.text}</span> <Source current={props.current} {...{ row, w, cite }} />
                  </li>
                ))}
            </ul>
            {!!tasks.length && (
              <>
                <h4>
                  <ListChecks size={17} />
                  {w.actions}
                  <small>
                    {s.done.length} / {tasks.length}
                  </small>
                </h4>
                <ul className="gn-tasks">
                  {tasks.map((row) => (
                    <Task key={row.time} {...props} row={row} />
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </AdaptiveHeight>
    </section>
  )
}
export function Notebook(props: Props) {
  const { w, s, send } = props
  return (
    <section className="gn-paper" aria-label={w[s.id]}>
      <div className="gn-page">
        <h2 tabIndex={-1}>{w[s.id]}</h2>
        <div className="gn-meta">
          <CalendarDays size={14} />
          {w[times[s.id]]}
          <div className="gn-guests">
            {people.map((p, i) => (
              <span key={p} className="gn-person" data-person={i} title={p} aria-label={p} role="img">
                {p[0]}
              </span>
            ))}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="gn-jump"
            aria-label={w.jump}
            title={w.jump}
            onClick={(e) => {
              const heading = e.currentTarget
                .closest(".gn-page")
                ?.querySelector<HTMLElement>(".gn-brief h3")
              heading?.scrollIntoView?.({ block: "start" })
              heading?.focus({ preventScroll: true })
            }}
          >
            <Sparkles size={14} />
            <span>{w.summary}</span>
          </Button>
        </div>
        <div className="gn-notes" data-placeholder={w.write}>
          <h3>
            <BookOpen size={17} />
            {w.notes}
          </h3>
          <RichTextEditor
            label={w.notes}
            value={notes(s.id, s, w)}
            onValueChange={(runs) => send({ type: "note", runs })}
          />
        </div>
        <Brief {...props} />
      </div>
    </section>
  )
}
