import "./assistant.css"
import { useEffect, useRef, useState } from "react"
import { Button, ContextMeter, Mentions, Popover } from "@limo-ui/react"
import {
  ArrowUp,
  AtSign,
  CalendarDays,
  Check,
  ChevronRight,
  CircleDashed,
  FileCode2,
  History,
  MessageCircle,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react"
import { checks, files, location, reference, type Ref } from "./model"
import type { Parcel } from "./CursorCase"
import { ids, interpret, limit, pending, used, type Turn } from "./session"
import type { Words } from "./copy"

function Timeline({ c }: { c: Words }) {
  return (
    <div className="pc-calendar">
      <div>
        <CalendarDays size={14} />
        {c.ordered}
        <strong>{c.today}</strong>
      </div>
      <div>
        <X size={14} />
        {c.actual}
        <strong>{c.sun}</strong>
      </div>
      <div>
        <Check size={14} />
        {c.expected}
        <strong>{c.tue}</strong>
      </div>
    </div>
  )
}
function Reference({ r, p, remove }: { r: Ref; p: Parcel; remove?: () => void }) {
  const stale = r.source !== p.s.docs[r.file]
  return (
    <span className="pc-ref" data-old={stale}>
      <button title={stale ? p.c.staleRef : r.text.slice(0, 150)} onClick={() => p.jump(r)}>
        <FileCode2 size={12} />
        {location(r)}
        {stale && <History size={11} aria-label={p.c.changed} />}
      </button>
      {remove && (
        <button aria-label={p.c.remove + " " + location(r)} onClick={remove}>
          <X size={12} />
        </button>
      )}
    </span>
  )
}
function Message({ p, t }: { p: Parcel; t: Turn }) {
  const { s, c } = p
  return (
    <article className="pc-message">
      <div className="pc-prompt">
        <div className="pc-refs">
          {t.refs.map((r) => (
            <Reference p={p} r={r} key={r.file} />
          ))}
        </div>
        {t.prompt || (t.intent === "ask" ? c.askPrompt : c[t.intent])}
      </div>
      <div className="pc-row pc-identity">
        <span>
          <Sparkles size={14} />
        </span>
        {t.intent === "ask" ? c.ask : c.agent}
        <div className="pc-spacer" />
        {ids.some((id) => s.docs[id] !== t.docs[id]) && (
          <button className="pc-plain" disabled={!!p.job} onClick={() => p.confirm(t.docs)}>
            <History size={13} />
            {c.reset}
          </button>
        )}
      </div>
      <p>
        {c[t.answer]}
        {t.count > 0 && " · " + t.count + " " + (t.count === 1 ? c.one : c.count)}
      </p>
      {t.answer === "why" && <Timeline c={c} />}
      {t.count > 0 && !pending(s) && s.review?.base === t.docs && (
        <button
          className="pc-plain pc-link"
          onClick={() => {
            p.show("review")
            p.talk(false)
          }}
        >
          {c.viewReview}
          <ChevronRight size={13} />
        </button>
      )}
    </article>
  )
}
function Context({ p }: { p: Parcel }) {
  const { s, c } = p
  const [open, toggle] = useState(false)
  return (
    <Popover
      title={c.ref}
      side="top"
      align="start"
      open={open}
      onOpenChange={toggle}
      className="pc-context"
      trigger={
        <Button size="sm" variant="ghost" aria-label={c.add + " · " + s.refs.length}>
          <AtSign size={15} />
          <span aria-hidden>{s.refs.length}</span>
        </Button>
      }
    >
      {ids.map((id) => (
        <Button
          key={id}
          variant="ghost"
          size="sm"
          onClick={() => {
            p.bind(reference(s.docs, id))
            toggle(false)
          }}
        >
          <FileCode2 size={14} />
          {files[id]}
          {s.refs.some((x) => x.file === id) && <Check size={14} />}
        </Button>
      ))}
      <ContextMeter
        label={c.context}
        max={limit}
        segments={s.refs.map((r) => ({ id: r.file, label: location(r), value: r.text.length }))}
      />
    </Popover>
  )
}
function Composer({ p }: { p: Parcel }) {
  const { s, c, mode, draft } = p
  const [expanded, expand] = useState(false)
  useEffect(() => {
    if (p.focusComposer.current) {
      p.input.current?.focus()
      p.focusComposer.current = false
    }
  }, [p.focusComposer, p.input])
  function remove(ref: Ref) {
    p.write(draft.replace(new RegExp("@" + ref.file + "\\b", "g"), ""))
    p.set((a) => ({ ...a, refs: a.refs.filter((r) => r.file !== ref.file), notice: null }))
  }
  function send() {
    if (!draft.trim() || p.job) return
    const intent = mode === "ask" ? "ask" : interpret(draft)
    if (!intent) {
      p.notify("unsupported")
      return
    }
    if (intent === "ask") {
      p.request(intent, undefined, draft, "chat")
      return
    }
    const file = intent === "weekend" ? "estimate" : intent === "tests" ? "tests" : "calendar"
    const scope = s.refs.find((r) => r.file === file)
    if (!scope) {
      p.notify("scope")
      return
    }
    p.request(intent, scope, draft, "chat")
  }
  const old = s.refs.some((r) => r.source !== s.docs[r.file])
  return (
    <div className="pc-compose" data-expanded={expanded}>
      {s.refs.length > 0 && (
        <button
          aria-expanded={expanded}
          className="pc-plain pc-toggle-refs"
          onClick={() => expand(!expanded)}
        >
          <FileCode2 size={13} />
          {c.ref} · {s.refs.length}
          <ChevronRight size={13} />
        </button>
      )}
      {old && s.notice !== "stale" && (
        <button className="pc-plain pc-link" onClick={p.refresh}>
          <RefreshCw size={13} />
          {c.refresh}
        </button>
      )}
      <div className="pc-refs" data-empty={!s.refs.length}>
        {s.refs.map((r) => (
          <Reference key={r.file} p={p} r={r} remove={() => remove(r)} />
        ))}
        {!s.refs.length && <small>{c.help}</small>}
      </div>
      <Mentions
        ref={p.input}
        aria-label={c.input}
        placeholder={mode === "ask" ? c.draft : c.agentDraft}
        maxLength={500}
        rows={2}
        options={ids.map((value) => ({ value, label: files[value] }))}
        value={draft}
        onValueChange={p.write}
        onMentionSelect={(item) => {
          const id = ids.find((id) => id === item.value)
          if (id) p.bind(reference(s.docs, id))
        }}
        onKeyDown={(e) => {
          if (
            e.key !== "Enter" ||
            e.shiftKey ||
            e.nativeEvent.isComposing ||
            e.keyCode === 229 ||
            e.currentTarget.hasAttribute("aria-controls")
          )
            return
          e.preventDefault()
          send()
        }}
      />
      <div className="pc-row">
        <div className="pc-mode">
          {(["ask", "agent"] as const).map((m) => (
            <button key={m} className="pc-plain" aria-pressed={mode === m} onClick={() => p.change(m)}>
              {c[m]}
            </button>
          ))}
        </div>
        <Context p={p} />
        <div className="pc-spacer" />
        <span className="pc-gauge" title={c.context + " · " + used(s.refs) + " / " + limit}>
          <CircleDashed size={13} />
          {Math.round((100 * used(s.refs)) / limit)}%
        </span>
        <Button size="sm" iconOnly aria-label={c.send} disabled={!draft.trim() || !!p.job} onClick={send}>
          <ArrowUp size={16} />
        </Button>
      </div>
    </div>
  )
}
export function Assistant({ p }: { p: Parcel }) {
  const { s, c } = p
  const log = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (log.current && s.history.length > 1) log.current.scrollTop = log.current.scrollHeight
  }, [s.history])
  const samples = checks(s.docs)
  const action = samples.some((row) => row.actual === "—")
    ? null
    : samples[0].actual !== samples[0].expected
      ? "weekend"
      : samples.length === 1
        ? "tests"
        : samples.some((row) => row.actual !== row.expected)
          ? "month"
          : null
  return (
    <section className="pc-assistant" aria-label={c.assist}>
      <div className="pc-row pc-assist-title">
        <MessageCircle size={15} />
        <strong>{c.assist}</strong>
        <div className="pc-spacer" />
        <span>{c.local}</span>
      </div>
      <div className="pc-log" ref={log} role="log" tabIndex={0}>
        {s.history.map((t, i) => (
          <Message p={p} key={i} t={t} />
        ))}
        {pending(s) > 0 ? (
          <button
            className="pc-plain pc-fast"
            onClick={() => {
              p.talk(false)
              p.show("review")
            }}
          >
            {c.review} · {pending(s)}
            <ChevronRight size={14} />
          </button>
        ) : (
          action && (
            <button className="pc-plain pc-fast" disabled={!!p.job} onClick={() => p.quick(action)}>
              <Sparkles size={14} />
              {c[action]}
              <ChevronRight size={14} />
            </button>
          )
        )}
      </div>
      <Composer p={p} />
    </section>
  )
}
