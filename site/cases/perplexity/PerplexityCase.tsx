import { Button, Drawer, Input, Select, Textarea, useRowSelection } from "@limo-ui/react"
import {
  ArrowUp,
  BookOpenText,
  Layers3,
  Menu,
  Plus,
  Search,
  SlidersHorizontal,
  Telescope,
} from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import {
  blank,
  initial,
  pending,
  questions,
  scopes,
  submit,
  updateLast,
  visibleDocs,
  type Scope,
  type Thread,
} from "./desk"
import { useQuarry } from "./locale"
import { Report } from "./Report"
import { Sources } from "./Sources"
import "./perplexity.css"

function History({
  threads,
  id,
  choose,
  create,
}: {
  threads: Thread[]
  id: number
  choose: (id: number) => void
  create: () => void
}) {
  const { t, display } = useQuarry()
  const [filter, setFilter] = useState("")
  const nav = useRef<HTMLElement>(null)
  const rows = threads.filter((thread) =>
    (thread.title + " " + display(thread.title)).toLowerCase().includes(filter.toLowerCase().trim()),
  )
  useRowSelection(nav, "[aria-current]", String(id), rows)
  return (
    <div className="quarry-history">
      <div className="quarry-brand">
        <Layers3 size={23} />
        Quarry
      </div>
      <Button variant="secondary" onClick={create}>
        <Plus size={16} />
        {t("New research")}
      </Button>
      <nav aria-label={t("Research history")}>
        <div className="quarry-search">
          <Search size={15} />
          <Input
            type="search"
            maxLength={320}
            placeholder={t("Search history")}
            aria-label={t("Search history")}
            value={filter}
            onValueChange={setFilter}
          />
        </div>
        <h2>{t("Recent research")}</h2>
        <section ref={nav}>
          {rows.map((row) => (
            <button
              key={row.id}
              aria-current={row.id === id ? "page" : undefined}
              onClick={() => choose(row.id)}
            >
              <span title={display(row.title)}>{display(row.title)}</span>
              {pending(row.turns.at(-1)) && (
                <small>{row.turns.at(-1)?.paused ? t("Paused") : t("Running")}</small>
              )}
            </button>
          ))}
          {!rows.length && <p role="status">{t("No matching threads")}</p>}
        </section>
      </nav>
      <div className="quarry-foot">
        <Telescope size={18} />
        <div>
          <strong>{t("Local simulation")}</strong>
          <br />
          {t("Perplexity-inspired")}
        </div>
      </div>
    </div>
  )
}

function Composer({
  thread,
  input,
  update,
  ask,
}: {
  thread: Thread
  input: RefObject<HTMLTextAreaElement | null>
  update: (next: Thread) => void
  ask: (text: string) => void
}) {
  const { t } = useQuarry()
  const busy = pending(thread.turns.at(-1))
  const label = thread.turns.length ? t("Ask a follow-up") : t("Start research")
  return (
    <form
      className="quarry-compose"
      onSubmit={(e) => {
        e.preventDefault()
        ask(thread.draft)
      }}
    >
      <Textarea
        ref={input}
        rows={1}
        maxLength={320}
        aria-label={t("Research question")}
        value={thread.draft}
        placeholder={busy ? t("Draft your next question…") : label + "…"}
        onValueChange={(draft) => update({ ...thread, draft })}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault()
            if (!e.repeat) ask(thread.draft)
          }
        }}
      />
      <div className="quarry-line">
        <SlidersHorizontal size={15} />
        <Select
          size="sm"
          aria-label={t("Search scope")}
          options={scopes.map((value) => ({ value, label: t(value) }))}
          value={thread.scope}
          onValueChange={(scope) => update({ ...thread, scope: scope as Scope })}
        />
        <Button
          type="submit"
          variant="accent"
          iconOnly
          aria-label={label}
          disabled={busy || !thread.draft.trim()}
        >
          <ArrowUp size={19} />
        </Button>
      </div>
    </form>
  )
}

export function PerplexityCase() {
  const { t, display } = useQuarry()
  const [threads, setThreads] = useState(initial)
  const [id, setId] = useState(0)
  const [panel, setPanel] = useState(true)
  const [overlay, setOverlay] = useState<"history" | "sources" | null>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const scroll = useRef<HTMLDivElement>(null)
  const showSources = useRef<HTMLButtonElement>(null)
  const sidebar = useRef<HTMLDivElement>(null)
  const destination = useRef<HTMLElement | null>(null)
  const offsets = useRef<Record<number, number>>({})
  const focus = useRef<"answer" | "input" | "source" | null>(null)
  const thread = threads.find((t) => t.id === id)!
  const latest = thread.turns.at(-1)
  const selected = thread.turns[thread.selected]
  const docs = visibleDocs(selected)
  const running = pending(latest) && !latest?.paused
  function update(next: Thread) {
    setThreads((prev) => prev.map((item) => (item.id === next.id ? next : item)))
  }
  useEffect(() => {
    if (!running || !latest) return
    const tick = window.setTimeout(() => {
      setThreads((prev) =>
        prev.map((t) =>
          t.id === id && t.turns.at(-1) === latest ? updateLast(t, { step: latest.step + 1 }) : t,
        ),
      )
    }, 1100)
    return () => window.clearTimeout(tick)
  }, [id, latest, running])
  useLayoutEffect(() => {
    if (scroll.current) scroll.current.scrollTop = offsets.current[id] ?? 0
  }, [id])
  useLayoutEffect(() => {
    if (focus.current === "input") input.current?.focus()
    if (focus.current === "answer") {
      const last = scroll.current?.querySelector<HTMLElement>("article:last-of-type h2")
      last?.focus({ preventScroll: true })
      last?.scrollIntoView({ block: "start" })
    }
    if (focus.current === "source" && sidebar.current) {
      sidebar.current.scrollTop = 0
      sidebar.current.focus({ preventScroll: true })
    }
    focus.current = null
  })
  function choose(next: number, create = false) {
    offsets.current = { ...offsets.current, [id]: scroll.current?.scrollTop ?? 0 }
    const retained =
      running && next !== id
        ? threads.map((t) => (t === thread ? updateLast(t, { paused: true }) : t))
        : threads
    setThreads(create ? [blank(next), ...retained] : retained)
    setId(next)
    destination.current = input.current
    setOverlay(null)
    focus.current = "input"
  }
  function create() {
    const empty = threads.find((t) => !t.turns.length && !t.draft)
    choose(empty?.id ?? threads.length, !empty)
  }
  function ask(text: string, keepDraft = true) {
    const next = submit(thread, text)
    if (next === thread) return
    focus.current = "answer"
    update(keepDraft ? { ...next, draft: thread.draft } : next)
  }
  function claimsFor(index: number, source: string | null) {
    if (!source) return []
    const article = scroll.current?.querySelectorAll("article")[index]
    const claims = Array.from(article?.querySelectorAll<HTMLElement>("[data-record]") ?? [])
      .filter((el) => el.dataset.record === source)
      .map((el) => el.querySelector<HTMLElement>("button"))
    return claims.length ? claims : [article?.querySelector<HTMLElement>("h2")]
  }
  function selectSource(index: number, source: string | null, trigger: HTMLButtonElement) {
    const claims = claimsFor(index, source)
    // Switching threads remounts the answer. The same record can occur in the lead and the table.
    const clicked = claims.indexOf(trigger)
    const previous = thread.selected === index && thread.source === source ? thread.occurrence : 0
    const occurrence = clicked < 0 ? previous : clicked
    destination.current =
      claims[occurrence] ?? (scroll.current?.contains(trigger) ? trigger : showSources.current)
    update({ ...thread, selected: index, source, occurrence })
  }
  function inspect(index: number, source: string | null, trigger: HTMLButtonElement) {
    selectSource(index, source, trigger)
    if (window.matchMedia("(max-width: 1099px)").matches) setOverlay("sources")
    else {
      setPanel(true)
      focus.current = "source"
    }
  }
  function back() {
    const claim = claimsFor(thread.selected, thread.source)[thread.occurrence]
    destination.current = claim ?? showSources.current
    claim?.scrollIntoView({ block: overlay ? "center" : "nearest" })
    if (overlay) {
      setOverlay(null)
    } else {
      update({ ...thread, source: null, occurrence: 0 })
      destination.current?.focus({ preventScroll: Boolean(claim) })
    }
  }
  function connectSource(index: number, source: string, trigger: HTMLButtonElement) {
    if (!panel || window.matchMedia("(max-width: 1099px)").matches) return
    selectSource(index, source, trigger)
    if (sidebar.current) sidebar.current.scrollTop = 0
  }
  const history = <History threads={threads} id={id} choose={choose} create={create} />
  const sources = {
    documents: docs,
    question: selected?.question,
    preparing: pending(selected),
    active: thread.source,
    preview: (doc: { id: string }, trigger: HTMLButtonElement) => inspect(thread.selected, doc.id, trigger),
    back,
  }
  return (
    <div className="quarry" data-panel={panel}>
      <aside>{history}</aside>
      <div className="quarry-center">
        <header className="quarry-line">
          <Button
            variant="ghost"
            size="sm"
            iconOnly
            className="quarry-menu"
            aria-label={t("Open history")}
            onClick={(e) => {
              destination.current = e.currentTarget
              setOverlay("history")
            }}
          >
            <Menu size={17} />
          </Button>
          <span>{t("Research")}</span>
          <span className="quarry-path">/</span>
          <strong>{display(thread.title)}</strong>
          <Button
            variant="ghost"
            size="sm"
            ref={showSources}
            aria-label={t("Show sources")}
            onClick={(e) => inspect(thread.selected, thread.source, e.currentTarget)}
          >
            <BookOpenText size={16} />
            <span>{t("Sources")}</span>
          </Button>
        </header>
        <div
          className="quarry-scroll"
          ref={scroll}
          tabIndex={0}
          role="region"
          aria-label={t("Research answers")}
        >
          <div className="quarry-paper" key={id}>
            {!latest && (
              <section className="quarry-welcome">
                <Telescope size={34} />
                <h2>{t("What would you like to explore?")}</h2>
                <p>{t("Search five fictional records from an eight-person design team’s AI pilot.")}</p>
                {questions.map((q) => (
                  <button key={q} onClick={() => ask(q)}>
                    {display(q)}
                    <Plus size={16} />
                  </button>
                ))}
              </section>
            )}
            {thread.turns.map((turn, index) => (
              <Report
                key={index}
                turn={turn}
                change={(changes) =>
                  update({
                    ...thread,
                    turns: thread.turns.map((item) => (item === turn ? { ...item, ...changes } : item)),
                  })
                }
                link={(source, trigger) => connectSource(index, source, trigger)}
                active={thread.selected === index ? thread.source : null}
                preview={(doc, trigger) => inspect(index, doc.id, trigger)}
                inspect={(trigger) => inspect(index, null, trigger)}
                pause={() => {
                  update(updateLast(thread, { paused: !turn.paused }))
                }}
                canRetry={!pending(latest)}
                hasDraft={Boolean(thread.draft)}
                retry={() => {
                  const next = submit(thread, turn.question, "All sources", turn)
                  if (next === thread) return
                  focus.current = "answer"
                  update({ ...next, draft: thread.draft })
                }}
                edit={() => {
                  if (!thread.draft) update({ ...thread, draft: turn.question })
                  input.current?.focus()
                }}
                follow={turn === latest ? ask : undefined}
              />
            ))}
          </div>
        </div>
        <div className="quarry-dock">
          <Composer thread={thread} input={input} update={update} ask={(text) => ask(text, false)} />
          <p>{t("Local simulation · Fictional sources only")}</p>
        </div>
      </div>
      {panel && (
        <div
          className="quarry-rail"
          ref={sidebar}
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key === "Escape") back()
          }}
        >
          <Sources
            {...sources}
            close={() => {
              setPanel(false)
              showSources.current?.focus()
            }}
          />
        </div>
      )}
      <Drawer
        className="quarry-sheet"
        title={t("Research history")}
        open={overlay === "history"}
        side="left"
        finalFocus={destination}
        onOpenChange={(open) => {
          if (!open) {
            destination.current?.scrollIntoView({ block: "nearest" })
            setOverlay(null)
          }
        }}
      >
        {overlay === "history" && history}
      </Drawer>
      <Drawer
        className="quarry-sheet"
        title={t("Source library")}
        open={overlay === "sources"}
        finalFocus={destination}
        onOpenChange={(open) => {
          if (!open) {
            destination.current?.scrollIntoView({ block: "nearest" })
            setOverlay(null)
          }
        }}
      >
        <Sources {...sources} inDrawer={overlay === "sources"} />
      </Drawer>
    </div>
  )
}
