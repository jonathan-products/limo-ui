import { Button, DockablePanel, Drawer, ResizablePanels, Select } from "@limo-ui/react"
import { useEffect, useLayoutEffect, useReducer, useRef, useState, type KeyboardEvent } from "react"
import {
  ChevronLeft,
  CodeXml,
  Columns2,
  Cpu,
  Eye,
  FileDiff,
  GitBranch,
  Menu,
  Network,
  Pause,
  Play,
  RefreshCw,
  Server,
} from "lucide-react"
import { Inspection } from "./Inspection"
import { Session, Terminal } from "./Session"
import { Monitor, Stage, Worktrees, type Fleet } from "./Worktrees"
import {
  applied,
  boot,
  cpu,
  elapsed,
  host,
  reduce,
  status,
  tickets,
  type Controller,
  type Action,
} from "./runtime"
import "./orca.css"

function useRuntime() {
  const [state, send] = useReducer(reduce, undefined, boot)
  const task = state.tasks[state.selected - 1]
  const running = state.tasks.filter((t) => status(t, state.online) === "Running").length
  const active = running > 0
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => send({ type: "tick" }), 1000)
    return () => window.clearInterval(timer)
  }, [active])
  return { state, task, online: state.online, send, running }
}
type Runtime = ReturnType<typeof useRuntime>
function RunButton({ task, send, online }: Controller) {
  const phase = status(task, online)
  const labels = {
    Offline: "Reconnect",
    Running: "Pause",
    Complete: "Run again",
    Failed: "Retry checks",
    Paused: "Resume",
  }
  const Icon = phase === "Running" ? Pause : phase === "Offline" || phase === "Failed" ? RefreshCw : Play
  return (
    <Button
      size="sm"
      variant={phase === "Running" ? "secondary" : "primary"}
      onClick={() => send(phase === "Offline" ? { type: "network" } : { type: "run", id: task.id })}
    >
      <Icon size={14} />
      {labels[phase]}
    </Button>
  )
}

function MobileRail({ state, send }: Fleet) {
  const [open, show] = useState(false)
  function act(action: Action) {
    send(action)
    if (action.type === "choose" || action.type === "launch") show(false)
  }
  return (
    <Drawer
      title="Worktrees"
      side="left"
      className="oc-drawer"
      open={open}
      onOpenChange={show}
      trigger={
        <Button size="sm" iconOnly variant="ghost" aria-label="Open worktrees">
          <Menu size={18} />
        </Button>
      }
    >
      <Worktrees state={state} send={act} />
    </Drawer>
  )
}

type Open = (event: { currentTarget: EventTarget | null }) => void
function Header({ runtime: r, openPanel, narrow }: { runtime: Runtime; openPanel: Open; narrow: boolean }) {
  const t = r.task
  return (
    <header className="oc-row oc-top">
      {narrow && <MobileRail {...r} />}
      <div className="oc-heading">
        <strong>{tickets[t.kind].title}</strong>
        <span className="oc-row">
          <GitBranch size={13} />
          {t.branch}
        </span>
      </div>
      <span className="oc-wide" role="status">
        <Stage {...r} />
      </span>
      <div className="oc-row oc-end">
        <Button
          className="oc-monitor"
          size="sm"
          variant="ghost"
          title="Agent monitor"
          aria-label={"Agent monitor · " + r.state.tasks.length + " agents"}
          onClick={openPanel}
        >
          <Network size={17} />
          <span className="oc-wide">{r.state.tasks.length} agents</span>
        </Button>
        <RunButton {...r} />
      </div>
    </header>
  )
}

function Parallel({ task: t, state, online, send }: Runtime) {
  const peer = state.tasks[t.peer - 1]
  const options = state.tasks
    .filter((item) => item.id !== t.id)
    .map((item) => ({ value: String(item.id), label: item.branch }))
  const props = { task: peer, online, send }
  return (
    <section className="oc-parallel" aria-label="Parallel worktree">
      <div className="oc-row">
        <Select
          aria-label="Parallel branch"
          size="sm"
          options={options}
          value={String(t.peer)}
          onValueChange={(id) => send({ type: "patch", id: t.id, change: { peer: Number(id) } })}
        />
        <RunButton {...props} />
      </div>
      <div className="oc-row">
        <strong>{tickets[peer.kind].title}</strong> {peer.model} · {cpu(peer, online)}% CPU{" "}
        <Stage {...props} />
      </div>
      <Terminal key={peer.id} {...props} />
    </section>
  )
}
function Inspector(props: { compact: boolean } & Runtime) {
  const { task: t, compact, send } = props
  const paired = t.paired && !compact
  const choose = (view: "diff" | "preview") =>
    send({ type: "patch", id: t.id, change: { view, inspect: true, paired: false } })
  return (
    <section className="oc-review" aria-label="Review workspace">
      <div className="oc-row oc-tabs">
        {compact && (
          <Button
            size="sm"
            iconOnly
            variant="ghost"
            aria-label="Back to session"
            data-destination="back"
            onClick={() => send({ type: "patch", id: t.id, change: { inspect: false } })}
          >
            <ChevronLeft size={16} />
          </Button>
        )}
        <button
          className="oc-row"
          aria-pressed={!paired && t.view === "preview"}
          onClick={() => choose("preview")}
        >
          <Eye size={15} />
          Preview
        </button>
        <button
          className="oc-row"
          aria-pressed={!paired && t.view === "diff"}
          onClick={() => choose("diff")}
        >
          <FileDiff size={15} />
          Diff
        </button>
        {!compact && (
          <button
            className="oc-row"
            aria-pressed={paired}
            onClick={() => send({ type: "patch", id: t.id, change: { paired: true } })}
          >
            <Columns2 size={15} />
            Parallel
          </button>
        )}
        {compact && <span className="oc-end">{applied(t) ? "2 files" : "No edits"}</span>}
      </div>
      {paired ? (
        <Parallel {...props} />
      ) : (
        <Inspection
          kind={t.kind}
          view={t.view}
          file={t.file}
          applied={applied(t)}
          sample={t.sample}
          onSample={(sample) => send({ type: "patch", id: t.id, change: { sample } })}
          onFile={(file) => send({ type: "patch", id: t.id, change: { file } })}
        />
      )}
    </section>
  )
}

function Workspace(r: Runtime) {
  const box = useRef<HTMLDivElement>(null)
  const [compact, change] = useState(false)
  const [size, resize] = useState(54)
  const [limits, set] = useState(40)
  const [short, limit] = useState(false)
  const { task: t, send } = r
  useLayoutEffect(() => {
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      change(width < 732)
      set(Math.min(46, Math.ceil(32400 / Math.max(width - 20, 1))))
      limit(height < 565)
    })
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  const session = <Session key={t.id} {...r} compact={compact || short} />
  const review = <Inspector key={t.id} {...r} compact={compact} />
  return (
    <div className="oc-stage" ref={box} data-compact={compact} data-short={short}>
      {compact ? (
        <>
          <div className="oc-row oc-mobile-tabs">
            <button
              className="oc-row"
              aria-pressed={!t.inspect}
              onClick={() => send({ type: "patch", id: t.id, change: { inspect: false } })}
            >
              <CodeXml size={16} />
              Session
            </button>
            <button
              className="oc-row"
              aria-pressed={t.inspect}
              onClick={() => send({ type: "patch", id: t.id, change: { inspect: true } })}
            >
              <Columns2 size={15} />
              Review
            </button>
          </div>
          {t.inspect ? review : session}
        </>
      ) : (
        <ResizablePanels
          label="Resize review"
          size={size}
          min={limits}
          max={100 - limits}
          onSizeChange={resize}
          primary={session}
          secondary={review}
        />
      )}
    </div>
  )
}
function Footer({ task: t, online, running }: Runtime) {
  return (
    <footer className="oc-row oc-foot">
      <span className="oc-row">
        <Server size={13} />
        {host(t)}
      </span>
      <span className="oc-row">
        <Cpu size={13} />
        {cpu(t, online)}% CPU
      </span>
      <span className="oc-wide">{t.model}</span>
      <span role="status" className="oc-small">
        <Stage task={t} online={online} />
      </span>
      <span className="oc-wide">{running} running</span>
      <span className="oc-end">
        <span className="oc-wide">Orca-inspired · </span>Local simulation
      </span>
    </footer>
  )
}

function Body({ runtime: r, openPanel }: { runtime: Runtime; openPanel: Open }) {
  const [narrow, set] = useState(() => typeof window !== "undefined" && window.innerWidth < 1010)
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(([entry]) => set(entry.contentRect.width < 1010))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  const { task: t, send } = r
  const nextFocus = useRef("")
  useLayoutEffect(() => {
    if (!nextFocus.current) return
    const target = box.current?.querySelector<HTMLElement>(nextFocus.current)
    target?.focus()
    nextFocus.current = ""
  })
  function shortcut(event: KeyboardEvent) {
    if (event.shiftKey && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
      if (
        event.nativeEvent.isComposing ||
        !event.currentTarget.contains(event.target as Node) ||
        (event.target as HTMLElement).closest(".oc-parallel")
      )
        return
      event.preventDefault()
      const field = t.pane === "terminal" ? "textarea" : "input"
      nextFocus.current =
        ".oc-session " + (status(t, r.online) === "Offline" ? "button[aria-pressed=true]" : field)
      send({
        type: "patch",
        id: t.id,
        change: { pane: t.pane === "terminal" ? "chat" : "terminal", inspect: false },
      })
    }
  }
  return (
    <div
      className="oc-body"
      data-narrow={narrow}
      ref={box}
      onKeyDown={shortcut}
      onClickCapture={(event) => {
        const from = (event.target as HTMLElement).closest<HTMLElement>("[data-destination]")?.dataset
          .destination
        if (from)
          nextFocus.current =
            (from === "file" ? ".oc-review" : ".oc-session") + " .oc-tabs button[aria-pressed=true]"
      }}
    >
      {!narrow && <Worktrees {...r} />}
      <Header runtime={r} openPanel={openPanel} narrow={narrow} />
      <div className="oc-main">
        {status(t, r.online) === "Offline" && (
          <div role="status" className="oc-frozen">
            Cloud 01 offline · {t.phase === "Running" ? "Suspended" : t.phase} at {elapsed(t)}s. Reconnect
            to restore this session.
          </div>
        )}
        <Workspace {...r} />
      </div>
      <Footer {...r} />
    </div>
  )
}

export function OrcaCase() {
  const runtime = useRuntime()
  return (
    <DockablePanel
      label="Agent monitor"
      className="oc-ide"
      defaultOpen={false}
      closeOnEscape
      panelWidth={348}
      dockBreakpoint={800}
      primary={({ openPanel }) => <Body runtime={runtime} openPanel={openPanel} />}
    >
      <Monitor {...runtime} />
    </DockablePanel>
  )
}
