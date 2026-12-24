import { useState } from "react"
import { Button, Drawer, SearchField } from "@limo-ui/react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { Lab } from "./PostHogCase"
import { person } from "./engine"
export type Selection = { ids: string[]; title: string }
function Explorer({ lab, selection }: { lab: Lab; selection: Selection }) {
  const { t, locale } = lab
  const [query, setQuery] = useState("")
  const [index, select] = useState(0)
  const ids = selection.ids.filter((id) => id.toLowerCase().includes(query.trim().toLowerCase()))
  const current = ids[index] ? person(ids[index]) : null
  const from = Math.floor(index / 6) * 6
  const deadline =
    current && lab.s.tab === "activation"
      ? Date.parse(current.events[0].at) + lab.s.query.window * 86400000
      : null
  const date = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: "UTC",
  })
  return (
    <div className="it-explorer">
      <SearchField
        value={query}
        onValueChange={(q) => {
          setQuery(q)
          select(0)
        }}
        placeholder={t.search}
        aria-label={t.search}
        clearLabel={t.clear}
      />
      {!current ? (
        <p role="status">{t.emptySearch}</p>
      ) : (
        <>
          <div className="it-pager">
            <strong>
              {from + 1}–{Math.min(ids.length, from + 6)} / {ids.length}
            </strong>
            <Button
              size="sm"
              iconOnly
              variant="secondary"
              aria-label={t.prev}
              disabled={!from}
              onClick={() => select(from - 6)}
            >
              <ChevronLeft size={15} />
            </Button>
            <Button
              size="sm"
              iconOnly
              variant="secondary"
              aria-label={t.next}
              disabled={from + 6 >= ids.length}
              onClick={() => select(from + 6)}
            >
              <ChevronRight size={15} />
            </Button>
          </div>
          <div className="it-ids">
            {ids.slice(from, from + 6).map((id, i) => (
              <button key={id} aria-pressed={current.id === id} onClick={() => select(from + i)}>
                {id}
              </button>
            ))}
          </div>
          <section aria-live="polite">
            <h3>{current.id}</h3>
            <p>
              {t[current.device]} · {t[current.channel]} · {t[current.plan]}
            </p>
            <h4>{t.events}</h4>
            {deadline !== null && (
              <p>
                {t.until} · {date.format(deadline)}
              </p>
            )}
            <ol>
              {current.events.map((e, i) => (
                <li key={i}>
                  <span>
                    {t[e.step]}
                    {deadline !== null && Date.parse(e.at) > deadline && <small>{t.late}</small>}
                  </span>
                  <time dateTime={e.at}>{date.format(new Date(e.at))}</time>
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </div>
  )
}
export function People({ lab }: { lab: Lab }) {
  const { selection, show, origin, t } = lab
  return (
    <Drawer
      title={selection?.title ?? t.cohort}
      description={t.fixture}
      open={!!selection}
      onOpenChange={(open) => {
        if (!open) show(null)
      }}
      finalFocus={origin}
      className="it-overlay it-people"
    >
      {selection && <Explorer lab={lab} selection={selection} />}
    </Drawer>
  )
}
