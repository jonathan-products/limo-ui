import { Button, DropdownMenu } from "@limo-ui/react"
import { ChevronDown, PanelBottomOpen, Play, Plus, RotateCw, Square, Workflow } from "lucide-react"
import { useEffect, useRef, useState } from "react"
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
  function add(kind: Kind) {
    const node = newStep(graph, kind, ++serial.current)
    change({ ...graph, nodes: [...graph.nodes, node] })
    choose(node.id)
  }
  function toggle() {
    if (running) {
      setRun((latest) => (latest ? { ...latest, stopped: true } : latest))
      show("results")
      return
    }
    const next = begin(graph)
    setRun(run?.error ? { ...next, index: run.index, outputs: run.outputs } : next)
    show("results")
  }
  const node = graph.nodes.find((n) => n.id === selected)!
  return { graph, run, running, current, choose, node, change, add, toggle, panel, show, setGraph }
}

export function StackAICase() {
  const { node, add, toggle, current, setGraph, ...state } = useWorkflow()
  const root = useRef<HTMLElement>(null)
  function jump(selector: string) {
    const target = root.current?.querySelector<HTMLElement>(selector)
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: "center", inline: "nearest" })
  }
  const { run, running } = state
  const Trigger = running ? Square : run?.error ? RotateCw : Play
  const runState = running ? "running" : run?.error ? "error" : run?.stopped ? "stopped" : run ? "complete" : "idle"
  return (
    <section ref={root} className="stack-ai-case" aria-label="Workflow builder">
      <header className="sa-header sa-row">
        <div className="sa-brand sa-row">
          <span className="sa-mark">
            <Workflow size={21} />
          </span>
          <div>
            <h2>Feedback digest</h2>
            <span>Stack AI-inspired · Local simulation</span>
          </div>
        </div>
        <div className="sa-row sa-actions">
          <Button
            className="sa-jump"
            variant="secondary"
            iconOnly
            aria-label="Show inspector"
            title="Show inspector"
            onClick={() => jump(".sa-inspector")}
          >
            <PanelBottomOpen size={17} />
          </Button>
          <DropdownMenu
            align="end"
            trigger={
              <Button variant="secondary" disabled={running}>
                <Plus size={16} />
                Add node
                <ChevronDown size={14} />
              </Button>
            }
            items={(Object.keys(kinds) as Kind[]).map((kind) => {
              const Icon = icons[kind]
              return { id: kind, label: kinds[kind], icon: <Icon size={16} />, onSelect: () => add(kind) }
            })}
          />
          <Button onClick={toggle} variant={running ? "secondary" : "accent"}>
            <Trigger size={15} />
            {running ? "Stop run" : run?.error ? "Retry" : "Run workflow"}
          </Button>
        </div>
      </header>
      <div className="sa-layout">
        <Canvas
          {...state}
          selected={node}
          move={(id, point) =>
            setGraph((g) => ({
              ...g,
              nodes: g.nodes.map((n) => (n.id === id ? { ...n, x: point.x, y: point.y } : n)),
            }))
          }
        />
        <Inspector {...state} node={node} returnToCanvas={() => jump('.sa-card[aria-pressed="true"]')} />
      </div>
      <footer className="sa-row sa-bottom">
        <span className="sa-row" role="status">
          <i data-state={runState} />
          {runState === "running" && "Running · " + current?.label}
          {runState === "error" && "Run failed · " + current?.label}
          {runState === "stopped" && "Run stopped"}
          {runState === "complete" && "Run complete"}
          {runState === "idle" && "Ready to run"}
        </span>
        <span>Drag to move · Select an arrow to connect</span>
      </footer>
    </section>
  )
}
