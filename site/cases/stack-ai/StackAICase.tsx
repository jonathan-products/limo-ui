import { Button, Input, Popover } from "@limo-ui/react"
import { Play, Plus, RotateCw, Square, Workflow, Search, PanelRightOpen, FlaskConical } from "lucide-react"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { Canvas, icons } from "./Canvas"
import { Inspector } from "./Inspector"
import {
  advance,
  begin,
  initial,
  kinds,
  newStep,
  tickMs,
  type Graph,
  type Kind,
  type Run,
  type Step,
} from "./workflow"
import "./stack-ai.css"

function useWorkflow() {
  const [graph, setGraph] = useState(initial)
  const [run, setRun] = useState<Run>()
  const [selected, setSelected] = useState("digest")
  const [panel, show] = useState("setup")
  const serial = useRef(initial.nodes.length)
  const running = !!run && !run.stopped && !run.error && run.index < run.order.length
  const current = run?.order[run.index]
  useEffect(() => {
    if (!running || !run) return
    const timer = setTimeout(() => {
      const result = advance(run)
      if (result.timedOut && current) {
        setGraph((latest) => ({
          ...latest,
          nodes: latest.nodes.map((n) => (n.id === current.id ? { ...n, fail: false } : n)),
        }))
      }
      setRun((latest) => (latest === run ? result : latest))
    }, tickMs)
    return () => clearTimeout(timer)
  }, [running, run, current])
  function choose(id: string) {
    setSelected(id)
    show("setup")
  }
  function change(next: Graph) {
    setGraph(next)
    setRun(undefined)
  }
  function add(kind: Kind, copy?: Step) {
    const step = newStep(graph, kind, ++serial.current)
    const node = copy
      ? { ...step, label: (copy.label + " copy").slice(0, 50), text: copy.text, format: copy.format }
      : step
    const edges = copy
      ? graph.edges.filter((e) => e.to === copy.id).map((e) => ({ ...e, to: node.id }))
      : []
    change({ nodes: [...graph.nodes, node], edges: [...graph.edges, ...edges] })
    choose(node.id)
  }
  function start(target?: string) {
    setRun(begin(graph, target))
    show("results")
  }
  function toggle() {
    if (running) {
      setRun((latest) => (latest ? { ...latest, stopped: true } : latest))
    } else if (run?.error) {
      setRun({ ...begin(graph, run.target), index: run.index, outputs: run.outputs })
    } else start()
    show("results")
  }
  const node = graph.nodes.find((n) => n.id === selected)!
  return {
    graph,
    run,
    running,
    current,
    choose,
    node,
    change,
    add,
    toggle,
    panel,
    show,
    setGraph,
    start,
    setSelected,
  }
}

const descriptions = {
  input: "Provide sample text or notes",
  model: "Summarize connected inputs",
  output: "Collect a brief or checklist",
}
function Library({ add, running }: { add: (kind: Kind) => void; running: boolean }) {
  const [query, search] = useState("")
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const choices = (Object.keys(kinds) as Kind[]).filter((k) =>
    (kinds[k] + " " + descriptions[k]).toLowerCase().includes(query.toLowerCase().trim()),
  )
  function select(kind: Kind) {
    add(kind)
    setOpen(false)
  }
  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing) return
    if (e.key === "Enter" && e.target === input.current && choices.length) select(choices[0])
    if (!["ArrowDown", "ArrowUp"].includes(e.key)) return
    e.preventDefault()
    const list = [...e.currentTarget.querySelectorAll<HTMLElement>("input,button")]
    const index = list.indexOf(e.target as HTMLElement) + (e.key === "ArrowDown" ? 1 : -1)
    list[(index + list.length) % list.length].focus()
  }
  return (
    <Popover
      open={open}
      onOpenChange={(value) => {
        search("")
        setOpen(value)
      }}
      initialFocus={input}
      title="Add a node"
      className="sa-library"
      align="end"
      trigger={
        <Button variant="secondary" disabled={running}>
          <Plus size={16} />
          Add node
        </Button>
      }
    >
      <div onKeyDown={navigate}>
        <div className="sa-search">
          <Search size={15} />
          <Input
            ref={input}
            placeholder="Search nodes"
            aria-label="Search nodes"
            value={query}
            onValueChange={search}
          />
        </div>
        <div role="menu" aria-label="Node types">
          {choices.map((kind) => {
            const Icon = icons[kind]
            return (
              <button
                type="button"
                role="menuitem"
                key={kind}
                aria-label={kinds[kind]}
                onClick={() => select(kind)}
              >
                <span className="sa-icon" data-kind={kind}>
                  <Icon size={18} />
                </span>
                <span>
                  <strong>{kinds[kind]}</strong>
                  <small>{descriptions[kind]}</small>
                </span>
                <Plus size={15} />
              </button>
            )
          })}
        </div>
        {!choices.length && <p role="status">No matching nodes. Try “text” or “AI”.</p>}
      </div>
    </Popover>
  )
}

function RunStatus({
  run,
  running,
  current,
}: Pick<ReturnType<typeof useWorkflow>, "run" | "running" | "current">) {
  const status = running
    ? "running"
    : run?.error
      ? "error"
      : run?.stopped
        ? "stopped"
        : run
          ? "complete"
          : "idle"
  const label = {
    running: "Running · " + current?.label,
    error: "Run failed · " + current?.label,
    stopped: "Run stopped",
    complete: "Run complete",
    idle: "Ready to run",
  }[status]
  return (
    <span className="sa-row" role="status" data-state={status}>
      <i />
      {label}
    </span>
  )
}

export function StackAICase() {
  const { node, add, toggle, current, setGraph, start, setSelected, ...state } = useWorkflow()
  const root = useRef<HTMLElement>(null)
  const [inspect, setInspect] = useState(false)
  function switchView(open: boolean) {
    const host = root.current
    if (!host) return
    setInspect(open)
    // Expose the destination before focusing it, including keyboard-only compact views.
    host.dataset.inspect = String(open)
    const target = host.querySelector<HTMLElement>(open ? ".sa-inspector" : '.sa-card[aria-pressed="true"]')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }
  const { run, running, graph } = state
  function locate(id: string) {
    setSelected(id)
    setInspect(false)
    requestAnimationFrame(() => switchView(false))
  }
  const Trigger = running ? Square : run?.error ? RotateCw : Play
  return (
    <section ref={root} className="stack-ai-case" aria-label="Workflow builder" data-inspect={inspect}>
      <header className="sa-header sa-row">
        <div className="sa-brand sa-row">
          <span className="sa-mark">
            <Workflow size={20} />
          </span>
          <h2>Feedback digest</h2>
          <span className="sa-local">
            <FlaskConical size={13} />
            Sandbox
          </span>
        </div>
        <div className="sa-row sa-actions">
          <Library
            running={running}
            add={(kind) => {
              add(kind)
              setInspect(true)
            }}
          />
          <Button
            className="sa-trigger"
            onClick={() => {
              toggle()
              setInspect(true)
            }}
            variant={running ? "secondary" : "accent"}
          >
            <Trigger size={14} fill={run?.error ? "none" : "currentColor"} />
            {running ? "Stop run" : run?.error ? "Retry" : "Run workflow"}
          </Button>
        </div>
      </header>
      <div className="sa-layout">
        <Canvas
          {...state}
          position={setGraph}
          selected={node}
          duplicate={() => add(node.kind, node)}
          openEditor={() => {
            state.show("setup")
            switchView(true)
            requestAnimationFrame(() =>
              root.current?.querySelector<HTMLInputElement>(".sa-inspector input")?.focus(),
            )
          }}
          move={(id, point) =>
            setGraph((g) => ({ ...g, nodes: g.nodes.map((n) => (n.id === id ? { ...n, ...point } : n)) }))
          }
        />
        <Inspector
          {...state}
          node={node}
          test={start}
          locate={locate}
          returnToCanvas={() => switchView(false)}
        />
      </div>
      <footer className="sa-row sa-bottom">
        <RunStatus run={run} running={running} current={current} />
        <span className="sa-count">
          {graph.nodes.length} nodes · {graph.edges.length} connections
        </span>
        <span className="sa-credit">Stack AI-inspired · Local simulation</span>
        <Button
          variant="secondary"
          size="sm"
          className="sa-jump"
          aria-label="Show inspector"
          onClick={() => switchView(true)}
        >
          <PanelRightOpen size={15} />
          Inspector
        </Button>
      </footer>
    </section>
  )
}
