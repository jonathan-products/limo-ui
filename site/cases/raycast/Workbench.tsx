import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Button, Checkbox, KeyboardShortcut, Textarea, AdaptiveHeight } from "@limo-ui/react"
import { ArrowLeft, ArrowRight, Check, ChevronRight, LockKeyhole, Sparkles, Undo2 } from "lucide-react"
import { assigned, extract, taskList, tidy, type Id } from "./model"
import { Tile } from "./Launcher"
import type { Desk } from "./RaycastCase"

function Page({
  d,
  children,
  actions,
  onDigit,
}: {
  d: Desk
  children: ReactNode
  actions?: ReactNode
  onDigit?: (n: number) => void
}) {
  const back = useRef<HTMLButtonElement>(null)
  const current = d.screen === "bind" || d.screen === "home" ? d.selected : d.screen
  const label = d.screen === "bind" ? d.t.bind : d.t[current]
  const body = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const first = body.current?.querySelector<HTMLElement>(
      d.screen === "board"
        ? "[role=checkbox]"
        : d.screen === "bind"
          ? ".gl-slots button"
          : "textarea,button:not(:disabled)",
    )
    ;(first ?? back.current)?.focus({ preventScroll: true })
  }, [d.screen])
  return (
    <div
      className="gl-page"
      data-screen={d.screen}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing) return
        if (onDigit && !e.metaKey && !e.ctrlKey && /^[1-9]$/.test(e.key)) {
          e.preventDefault()
          onDigit(Number(e.key))
        }
        if (e.key === "Escape") {
          e.preventDefault()
          d.home()
        }
      }}
    >
      <div className="gl-top">
        <Button iconOnly variant="ghost" ref={back} aria-label={d.t.back} onClick={() => d.home()}>
          <ArrowLeft size={18} />
        </Button>
        <Tile id={current} />
        <h2>{label}</h2>
        <KeyboardShortcut keys={["Esc"]} />
      </div>
      <div className="gl-content" ref={body} tabIndex={0} role="region" aria-label={label}>
        {children}
      </div>
      <footer className="gl-foot">
        <Button variant="ghost" size="sm" onClick={() => d.home()}>
          {actions && !(d.screen === "vault" && d.s.access) ? d.t.dismiss : d.t.done}
        </Button>
        <span className="gl-fill" />
        {actions}
      </footer>
    </div>
  )
}

function Review(d: Desk) {
  const { s, t } = d
  const text = s.data.note ?? t.initial
  const list = taskList(s.data, t)
  const pending = extract(text, list)
  const [skipped, skip] = useState<number[]>([])
  const selected = pending.filter((_, i) => !skipped.includes(i))
  const cleaned = tidy(text)
  const create = d.screen === "extract"
  const blocked = create ? !pending.length : cleaned === text
  function apply() {
    if (create)
      d.write(
        { ...s.data, note: text, tasks: [...list, ...selected.map((text) => ({ text, done: false }))] },
        "created",
        "board",
      )
    else d.write({ ...s.data, note: cleaned }, "saved")
  }
  return (
    <Page
      d={d}
      actions={
        <Button size="sm" disabled={blocked || (create && !selected.length)} onClick={apply}>
          {create ? t.add(selected.length) : t.apply}
          <ArrowRight size={14} />
        </Button>
      }
    >
      <div className="gl-callout">
        <Sparkles size={18} />
        <div>
          <b>{t.localRules}</b>
          <p>{create ? t.ruleExtract : t.ruleTidy}</p>
        </div>
      </div>
      <div className="gl-split">
        <div>
          <h3>
            {t.before} · {t.brief}
          </h3>
          <p>{text}</p>
        </div>
        <div>
          <h3>{t.after}</h3>
          {blocked ? (
            <p>{create ? t.emptyTasks : t.same}</p>
          ) : create ? (
            pending.map((task, i) => (
              <div className="gl-task" key={i}>
                <Checkbox
                  label={task}
                  checked={!skipped.includes(i)}
                  onCheckedChange={(include) =>
                    skip((previous) => (include ? previous.filter((v) => v !== i) : [...previous, i]))
                  }
                />
              </div>
            ))
          ) : (
            <p>{cleaned}</p>
          )}
        </div>
      </div>
    </Page>
  )
}

function Brief(d: Desk) {
  const { s, t } = d
  const [draft, set] = useState(s.data.note ?? t.initial)
  return (
    <Page
      d={d}
      actions={
        <Button
          size="sm"
          disabled={!draft.trim()}
          onClick={() => d.write({ ...s.data, note: draft }, "saved")}
        >
          {t.save}
        </Button>
      }
    >
      <h3>{t.brief}</h3>
      <Textarea rows={7} aria-label={t.brief} value={draft} maxLength={600} onValueChange={set} />
      <small>{draft.length} / 600</small>
      {!draft.trim() && <p role="alert">{t.required}</p>}
    </Page>
  )
}

function Board(d: Desk) {
  const { s, t } = d
  const tasks = taskList(s.data, t)
  const undo = useRef<HTMLButtonElement>(null)
  const count = tasks.filter((x) => x.done).length
  return (
    <Page d={d}>
      <div className="gl-line">
        <h3>
          {t.listHint} · {count}/{tasks.length} {t.complete}
        </h3>
        {s.past.length > 0 && s.past[0].tasks !== s.data.tasks && (
          <Button
            size="sm"
            ref={undo}
            variant="secondary"
            onClick={() => {
              if (s.past.length === 1 || s.past[0].tasks === s.past[1].tasks)
                undo.current?.closest<HTMLElement>(".gl-content")?.focus()
              d.undo()
            }}
          >
            <Undo2 size={15} />
            {t.undo}
          </Button>
        )}
      </div>
      <div role="status">{d.notice ? String(t[d.notice]) : null}</div>
      {tasks.map((task, i) => (
        <div className="gl-check" data-done={task.done} key={i}>
          <Checkbox
            label={task.text}
            checked={task.done}
            onCheckedChange={(done) => {
              d.dispatch({
                type: "write",
                data: { ...s.data, tasks: tasks.map((item, n) => (i === n ? { ...item, done } : item)) },
              })
              d.notify(null)
            }}
          />
        </div>
      ))}
    </Page>
  )
}

function Bind(d: Desk) {
  const { s, t, selected: id } = d
  const [slot, pick] = useState(s.keys[id] ?? 0)
  const other = assigned(s, slot)
  const conflict = other && other !== id
  function save(n: number) {
    d.dispatch({ type: "bind", id, slot: n })
    d.home(n ? "bound" : "removed")
  }
  return (
    <Page
      d={d}
      onDigit={pick}
      actions={
        <Button size="sm" disabled={!slot || conflict} onClick={() => save(slot)}>
          {t.saveKey}
        </Button>
      }
    >
      <div className="gl-line">
        <h3>{t[id]}</h3>
        {s.keys[id] && (
          <Button size="sm" variant="ghost" onClick={() => save(0)}>
            {t.remove}
          </Button>
        )}
      </div>
      <p className="gl-keyhint" role={conflict ? "alert" : undefined}>
        {conflict ? t.conflict + " · " + t[other] : t.keyHint}
      </p>
      <div className="gl-slots">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <Button
            key={n}
            variant="secondary"
            aria-pressed={slot === n}
            aria-label={"Alt + " + n}
            onClick={() => pick(n)}
          >
            Alt + {n}
          </Button>
        ))}
      </div>
    </Page>
  )
}
function Vault(d: Desk) {
  const { s, t } = d
  const [denied, set] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const toggle = () => {
    if (!s.access) d.dispatch({ type: "visit", id: "vault" })
    set(false)
    d.dispatch({ type: "access" })
    button.current?.focus()
  }
  return (
    <Page
      d={d}
      actions={
        <Button size="sm" ref={button} onClick={toggle}>
          {s.access ? t.lock : t.allow}
        </Button>
      }
    >
      {s.access ? (
        <div className="gl-pass">
          <span>{t.project}</span>
          <strong>{t.pass}</strong>
          <span>{t.time}</span>
          <code>GL–A / 042</code>
        </div>
      ) : (
        <>
          <LockKeyhole size={25} />
          <h3>{t.access}</h3>
          <p>{t.why}</p>
          <Button variant="secondary" onClick={() => set(true)}>
            {t.deny}
          </Button>
          <AdaptiveHeight>{denied && <p role="alert">{t.denied}</p>}</AdaptiveHeight>
        </>
      )}
    </Page>
  )
}
function Snippets(d: Desk) {
  const { s, t } = d
  const items = ["arrival", "timing", "lighting"] as const
  const [key, set] = useState<(typeof items)[number]>("arrival")
  const next =
    (s.data.note ?? t.initial) + "\n" + t[(key + "Text") as "arrivalText" | "timingText" | "lightingText"]
  return (
    <Page
      d={d}
      actions={
        <Button
          size="sm"
          disabled={next.length > 600}
          onClick={() => d.write({ ...s.data, note: next }, "added")}
        >
          {t.append}
        </Button>
      }
    >
      {items.map((id) => (
        <button className="gl-row" aria-pressed={key === id} key={id} onClick={() => set(id)}>
          {t[id]}
          {key === id ? <Check size={16} /> : <ChevronRight size={16} />}
        </button>
      ))}
      <h3>{t.after}</h3>
      <p>{next}</p>
      {next.length > 600 && <p role="alert">{t.limit}</p>}
    </Page>
  )
}
function Recent(d: Desk) {
  return (
    <Page d={d}>
      {d.s.recent.length === 0 && <p>{d.t.emptyRecent}</p>}
      {d.s.recent.map((id: Id) => (
        <button className="gl-row" key={id} onClick={() => d.run(id)}>
          <Tile id={id} />
          {d.t[id]}
          <ChevronRight size={16} />
        </button>
      ))}
    </Page>
  )
}
export function Workbench(d: Desk) {
  if (d.screen === "board") return <Board {...d} />
  if (d.screen === "note") return <Brief {...d} />
  if (d.screen === "bind") return <Bind {...d} />
  if (d.screen === "vault") return <Vault {...d} />
  if (d.screen === "snippets") return <Snippets {...d} />
  if (d.screen === "log") return <Recent {...d} />
  return <Review {...d} />
}
