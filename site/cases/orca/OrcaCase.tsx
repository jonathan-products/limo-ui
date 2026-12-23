import { Button, DockablePanel, Drawer, ResizablePanels } from "@limo-ui/react"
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
import { Session } from "./Session"
import { Monitor, Stage, Worktrees, type Fleet } from "./Worktrees"
import { applied, boot, cpu, host, reduce, status, tickets, type Controller, type Action } from "./runtime"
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
          iconOnly
          size="sm"
          variant="ghost"
          title="Agent monitor"
          aria-label="Agent monitor"
          onClick={openPanel}
        >
          <Network size={17} />
        </Button>
        <RunButton {...r} />
      </div>
    </header>
  )
}

function Inspector({ task: t, send, compact }: { compact: boolean } & Controller) {
  const choose = (view: "diff" | "preview") =>
    send({ type: "patch", id: t.id, change: { view, inspect: true } })
  return (
    <section className="oc-review" aria-label="Review workspace">
      <div className="oc-row oc-tabs">
        {compact && (
          <Button
            size="sm"
            iconOnly
            variant="ghost"
            aria-label="Back to session"
            onClick={() => send({ type: "patch", id: t.id, change: { inspect: false } })}
          >
            <ChevronLeft size={16} />
          </Button>
        )}
        <button className="oc-row" aria-pressed={t.view === "preview"} onClick={() => choose("preview")}>
          <Eye size={15} />
          Preview
        </button>
        <button className="oc-row" aria-pressed={t.view === "diff"} onClick={() => choose("diff")}>
          <FileDiff size={15} />
          Diff
        </button>
        <span className="oc-end">{applied(t) ? "2 files" : "No edits"}</span>
      </div>
      <Inspection
        kind={t.kind}
        view={t.view}
        file={t.file}
        applied={applied(t)}
        sample={t.sample}
        onSample={(sample) => send({ type: "patch", id: t.id, change: { sample } })}
        onFile={(file) => send({ type: "patch", id: t.id, change: { file } })}
      />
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
      <span>{t.model}</span>
      <span className="oc-wide">{running} running</span>
      <span className="oc-end">
        <span className="oc-wide">Orca-inspired · </span>Local simulation
      </span>
    </footer>
  )
}

function Body({ runtime: r, openPanel }: { runtime: Runtime; openPanel: Open }) {
  const [narrow, set] = useState(() => window.innerWidth < 1010)
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!window.ResizeObserver) return
    const observer = new ResizeObserver(([entry]) => set(entry.contentRect.width < 1010))
    observer.observe(box.current!)
    return () => observer.disconnect()
  }, [])
  const { task: t, send } = r
  function shortcut(event: KeyboardEvent) {
    if (event.shiftKey && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "j") {
      event.preventDefault()
      send({
        type: "patch",
        id: t.id,
        change: { pane: t.pane === "terminal" ? "chat" : "terminal", inspect: false },
      })
    }
  }
  return (
    <div className="oc-body" data-narrow={narrow} ref={box} onKeyDown={shortcut}>
      {!narrow && <Worktrees {...r} />}
      <Header runtime={r} openPanel={openPanel} narrow={narrow} />
      <Workspace {...r} />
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
