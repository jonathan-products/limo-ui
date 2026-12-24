import { useCallback, useEffect, useRef, useState, type RefObject } from "react"
import { Button, CommandPalette, Drawer, Segmented, Textarea } from "@limo-ui/react"
import {
  ArrowUp,
  Braces,
  Command,
  FileDiff,
  GitFork,
  PanelLeft,
  Play,
  Plus,
  Redo2,
  SlidersHorizontal,
  Square,
  Undo2,
  X,
} from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import { copy, nameOf, promptText } from "./copy"
import { change, create, fork, fresh, type Session, type Action } from "./session"
import { Inspector, Navigation, Preferences, type Controls } from "./Panels"
import { Transcript } from "./Transcript"
import "./opencode.css"

function Clock({ s, update }: { s: Session; update: (id: string, a: Action) => void }) {
  const run = s.active
  useEffect(() => {
    if (!run || run.blocked || run.paused || run.phase === "ask") return
    const timer = setTimeout(
      () => update(s.id, { type: "tick", id: run.id }),
      run.phase === "test" ? 1600 : 900,
    )
    return () => clearTimeout(timer)
  }, [s.id, run, update])
  return null
}
type ComposerProps = Controls & {
  focus: RefObject<HTMLTextAreaElement | null>
  settings: () => void
  send: () => void
  error: boolean
}
function Composer({ s, t, act, focus, settings, send, error }: ComposerProps) {
  const run = s.active
  const draft = promptText(s.draft, t)
  return (
    <div className="sb-bottom">
      {s.model === "Nova" && <p role="alert">{t.offline}</p>}
      {error && <p role="alert">{t.unknown}</p>}
      <div className="sb-composer">
        <Textarea
          rows={2}
          maxLength={1200}
          aria-label={t.prompt}
          ref={focus}
          placeholder={s.active ? t.next : t.placeholder}
          value={draft}
          onValueChange={(value) => act({ type: "draft", value })}
          onKeyDown={(event) => {
            if (
              event.key !== "Enter" ||
              event.shiftKey ||
              event.nativeEvent.isComposing ||
              event.keyCode === 229
            )
              return
            event.preventDefault()
            if (!run) send()
          }}
        />
        <div className="sb-line sb-actions">
          {run ? (
            <>
              <span role="status">
                {run.paused ? t.paused : run.model} · {run.phase === "ask" ? t.edit : t[run.phase]}
              </span>
              {run.phase !== "ask" && !run.blocked && (
                <Button size="sm" onClick={() => act({ type: run.paused ? "resume" : "pause" })}>
                  {run.paused ? <Play size={14} /> : <Square size={12} />}
                  {run.paused ? t.resume : t.pause}
                </Button>
              )}
              <Button
                size="sm"
                iconOnly
                variant="secondary"
                title={t.cancel}
                aria-label={t.cancel}
                onClick={() => act({ type: "cancel" })}
              >
                <X size={16} />
              </Button>
            </>
          ) : (
            <>
              <Segmented
                aria-label={t.mode}
                value={s.mode}
                options={[
                  { value: "plan", label: t.plan },
                  { value: "build", label: t.build },
                ]}
                onValueChange={(value) => act({ type: "mode", value: value as Session["mode"] })}
              />
              <Button
                size="sm"
                variant="ghost"
                aria-label={t.model + " · " + s.model + " · " + t.tools + " " + s.tools.length}
                title={t.selectTools}
                onClick={settings}
              >
                <SlidersHorizontal size={15} />
                {s.model}
                <span>{s.tools.length}</span>
              </Button>
              <Button
                size="sm"
                iconOnly
                className="sb-send"
                disabled={!draft.trim() || (s.model === "Nova" && !draft.startsWith("/"))}
                aria-label={t.send}
                onClick={send}
              >
                <ArrowUp size={18} />
              </Button>
            </>
          )}
        </div>
      </div>
      <div className="sb-line sb-foot">
        <span>
          <i />
          {t.local}
        </span>
        <span>{s.mode === "plan" ? t.planHint : t.buildHint}</span>
      </div>
    </div>
  )
}
function useSessions() {
  const [list, set] = useState(create)
  const [id, select] = useState("1")
  const [q, filter] = useState("")
  const [expanded, expand] = useState(["1"])
  const [matches, showMatches] = useState<string[]>([])
  function search(value: string) {
    filter(value)
    showMatches(list.map((item) => item.id))
  }
  function reveal(id: string) {
    const ancestors = (key: string): string[] => {
      const item = list.find((item) => item.id === key)
      return item?.parent ? [key, ...ancestors(item.parent)] : [key]
    }
    expand((prev) => [...new Set([...prev, ...ancestors(id)])])
  }
  const s = list.find((item) => item.id === id)!
  const update = useCallback(
    (id: string, a: Action) => set((prev) => prev.map((item) => (item.id === id ? change(item, a) : item))),
    [],
  )
  function add(count?: number, swift = false) {
    const next = String(list.length + 1)
    const entry = count ? fork(s, count, next) : fresh(next)
    set((prev) => [...prev, swift ? { ...entry, model: "Swift", draft: { key: "fast" } } : entry])
    select(next)
    filter("")
    if (count) reveal(s.id)
  }
  return {
    list,
    s,
    select,
    q,
    filter: search,
    expand: q.trim() ? showMatches : expand,
    expanded: q.trim() ? matches : expanded,
    update,
    add,
  }
}
export function OpenCodeCase({ locale }: { locale?: Locale }) {
  const site = useLocale()
  const t = copy[locale ?? site.locale]
  const { list, s, select, q, filter, expand, expanded, update, add } = useSessions()
  const [panel, show] = useState<"sessions" | "changes" | "models" | "commands" | null>(null)
  const [compare, setCompare] = useState(true)
  const [error, setError] = useState(false)
  const workspace = useRef<HTMLDivElement>(null)
  const focus = useRef<HTMLTextAreaElement>(null)
  function focusPrompt() {
    const node = focus.current
    if (!node) return
    if (window.matchMedia?.("(pointer: coarse)").matches) {
      node.blur()
      node.closest(".sb-center")?.querySelector<HTMLElement>(".sb-log")?.focus({ preventScroll: true })
    } else node.focus({ preventScroll: true })
  }
  const parent = list.find((item) => item.id === s.parent)
  const close = () => {
    show(null)
    setError(false)
  }
  const act = (action: Action) => {
    setError(false)
    update(s.id, action)
    if (["enable", "send", "fix", "cancel", "approve", "reject"].includes(action.type)) focusPrompt()
  }
  const controls = { s, t, act }
  function go(id: string) {
    close()
    select(id)
    setCompare(true)
  }
  function branch(count?: number, swift = false) {
    close()
    add(count, swift)
    setCompare(true)
    focusPrompt()
  }
  function suggest(build: boolean) {
    if (build) act({ type: "model", value: "Atlas" })
    act({ type: "mode", value: build ? "build" : "plan" })
    act({ type: "draft", value: { key: build ? "patch" : "question" } })
    focusPrompt()
  }
  function restore(type: "undo" | "redo") {
    act({ type })
    focusPrompt()
  }
  const items = [
    { id: "new", label: t.new, icon: <Plus />, onSelect: () => branch() },
    {
      id: "fork",
      label: t.fork,
      icon: <GitFork />,
      disabled: !s.turns.length,
      onSelect: () => branch(s.turns.length),
    },
    {
      id: "undo",
      label: t.undo,
      icon: <Undo2 />,
      disabled: !s.turns.length || !!s.active,
      onSelect: () => restore("undo"),
    },
    {
      id: "redo",
      label: t.redo,
      icon: <Redo2 />,
      disabled: !s.future.length || !!s.active,
      onSelect: () => restore("redo"),
    },
    {
      id: "models",
      label: t.models + " · " + t.tools,
      icon: <SlidersHorizontal />,
      disabled: !!s.active,
      onSelect: () => show("models"),
    },
    {
      id: "agents",
      label: t.mode + " · " + (s.mode === "plan" ? t.build : t.plan),
      icon: <Braces />,
      disabled: !!s.active,
      onSelect: () => act({ type: "mode", value: s.mode === "plan" ? "build" : "plan" }),
    },
    { id: "sessions", label: t.sessions, icon: <PanelLeft />, onSelect: () => show("sessions") },
    { id: "changes", label: t.changes, icon: <FileDiff />, onSelect: () => show("changes") },
  ].map((item) => ({ ...item, shortcut: "/" + item.id, keywords: ["/" + item.id] }))
  function send() {
    const text = promptText(s.draft, t).trim()
    if (!text) return
    if (!text.startsWith("/")) {
      act({ type: "send" })
      return
    }
    const command = items.find((item) => item.shortcut === text && !item.disabled)
    if (text !== "/" && !command) {
      setError(true)
      return
    }
    act({ type: "draft", value: "" })
    if (command) command.onSelect()
    else show("commands")
  }
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (
        e.key.toLowerCase() === "k" &&
        (e.ctrlKey || e.metaKey) &&
        !e.isComposing &&
        !e.defaultPrevented &&
        (!(e.target instanceof Node) ||
          e.target === document.body ||
          workspace.current?.contains(e.target)) &&
        !document.querySelector('[role="dialog"]')
      ) {
        e.preventDefault()
        show("commands")
      }
    }
    window.addEventListener("keydown", keys)
    return () => window.removeEventListener("keydown", keys)
  }, [])
  const nav = (
    <Navigation {...{ s, t, list, q, filter, expanded, expand }} select={go} add={() => branch()} />
  )
  const inspector = <Inspector {...{ s, t, parent, compare }} select={go} onCompare={setCompare} />
  return (
    <div ref={workspace} className="sb-case" lang={locale ?? site.locale}>
      {list.map((item) => (
        <Clock key={item.id} s={item} update={update} />
      ))}
      <div className="sb-grid">
        <aside className="sb-rail" aria-label={t.sessions}>
          <div className="sb-head sb-brand">
            <div>
              <i />
              <i />
              <i />
            </div>
            Switchback
          </div>
          {nav}
        </aside>
        <section className="sb-center">
          <div className="sb-head">
            <Button
              size="sm"
              variant="ghost"
              className="sb-mobile"
              iconOnly
              aria-label={t.sessions}
              onClick={() => show("sessions")}
            >
              <PanelLeft size={17} />
            </Button>
            <div className="sb-title" title={nameOf(s, t)}>
              <span>
                Parcel Studio <b>/</b>{" "}
              </span>
              <strong>{nameOf(s, t)}</strong>
            </div>
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              aria-label={t.undo}
              title={t.undo}
              disabled={!!s.active || !s.turns.length}
              onClick={() => restore("undo")}
            >
              <Undo2 size={16} />
            </Button>
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              className="sb-redo"
              aria-label={t.redo}
              title={t.redo}
              disabled={!!s.active || !s.future.length}
              onClick={() => restore("redo")}
            >
              <Redo2 size={16} />
            </Button>
            <CommandPalette
              className="sb-palette"
              items={items}
              open={panel === "commands"}
              onOpenChange={(open) => show(open ? "commands" : null)}
              trigger={
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={t.commands}
                  title={t.commands + " (⌘ K / Ctrl K)"}
                >
                  <Command size={15} />
                  <span>K</span>
                </Button>
              }
            />
            <Button
              size="sm"
              iconOnly
              variant="ghost"
              className="sb-compact"
              aria-label={t.changes}
              onClick={() => show("changes")}
            >
              <FileDiff size={17} />
            </Button>
          </div>
          <Transcript {...controls} branch={branch} suggest={suggest} />
          <Composer focus={focus} {...controls} settings={() => show("models")} send={send} error={error} />
        </section>
        <aside className="sb-right" aria-label={t.changes}>
          <div className="sb-head">
            <FileDiff size={16} />
            {t.changes}
          </div>
          {inspector}
        </aside>
      </div>
      <Drawer
        className="sb-panel"
        title={t.sessions}
        side="left"
        open={panel === "sessions"}
        onOpenChange={(v) => !v && close()}
      >
        {nav}
      </Drawer>
      <Drawer
        className="sb-panel"
        title={t.changes}
        open={panel === "changes"}
        onOpenChange={(v) => !v && close()}
      >
        {inspector}
      </Drawer>
      <Drawer
        className="sb-panel"
        title={t.models + " · " + t.tools}
        open={panel === "models"}
        onOpenChange={(v) => !v && close()}
      >
        <Preferences {...controls} />
      </Drawer>
    </div>
  )
}
