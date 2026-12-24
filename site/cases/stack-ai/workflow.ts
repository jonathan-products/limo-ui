import type { Locale } from "../../i18n"
import type { TraceSpan, WorkflowEdge, WorkflowNode } from "@limo-ui/react"

export const kinds = { input: "Text input", model: "AI step", output: "Output" }
export type Kind = keyof typeof kinds
export interface Step extends WorkflowNode {
  kind: Kind
  text: string
  labelEdited?: boolean
  textEdited?: boolean
  fail?: boolean
  format?: "brief" | "checklist"
}
export interface Graph {
  nodes: readonly Step[]
  edges: readonly WorkflowEdge[]
}

export const initial: Graph = {
  nodes: [
    {
      id: "notes",
      label: "Customer notes",
      kind: "input",
      x: 30,
      y: 30,
      text: "Teams want a shared inbox. They lose track of replies across channels.",
    },
    {
      id: "usage",
      label: "Usage report",
      kind: "input",
      x: 30,
      y: 278,
      text: "42% of teams export their feedback each week. Exports peaked on Friday.",
    },
    {
      id: "digest",
      label: "Analyze feedback",
      kind: "model",
      x: 314,
      y: 154,
      text: "Key findings from this week:\n{{input}}",
    },
    { id: "brief", label: "Weekly brief", kind: "output", x: 598, y: 30, text: "Product insights" },
    {
      id: "actions",
      format: "checklist",
      label: "Review queue",
      kind: "output",
      x: 598,
      y: 278,
      text: "For the next team review",
    },
  ],
  edges: [
    { from: "notes", to: "digest" },
    { from: "usage", to: "digest" },
    { from: "digest", to: "brief" },
    { from: "digest", to: "actions" },
  ],
}

export function dependencies(graph: Graph, id: string) {
  return graph.nodes.filter((node) => graph.edges.some((e) => e.from === node.id && e.to === id))
}

export function ordered(graph: Graph): Step[] {
  const visit = (done: Step[]): Step[] => {
    const ready = graph.nodes.find(
      (n) => !done.includes(n) && dependencies(graph, n.id).every((d) => done.includes(d)),
    )
    return ready ? visit([...done, ready]) : done
  }
  return visit([])
}

export function connectionIssue(graph: Graph, edge: WorkflowEdge) {
  const { from, to } = edge
  if (from === to) return "Choose a different node."
  if (graph.nodes.some((n) => n.id === to && n.kind === "input"))
    return "Text inputs cannot receive connections."
  if (graph.edges.some((e) => e.from === from && e.to === to)) return "Already connected."
  if (ordered({ ...graph, edges: [...graph.edges, edge] }).length !== graph.nodes.length)
    return "That connection would create a cycle."
}

export function newStep(graph: Graph, kind: Kind, serial: number): Step {
  const x = { input: 30, model: 314, output: 598 }[kind]
  const y = Math.max(30, ...graph.nodes.filter((n) => Math.abs(n.x - x) < 230).map((n) => n.y + 244))
  return {
    id: "step-" + serial,
    label: kinds[kind] + " " + serial,
    kind,
    x,
    y,
    text:
      kind === "model"
        ? "Highlights:\n{{input}}"
        : kind === "input"
          ? "Enter a new observation."
          : "Team report",
  }
}

export const tickMs = 400
export interface Run {
  graph: Graph
  /** Language of this run’s input/output snapshot; switching the shell does not rewrite history. */
  locale?: Locale
  target?: string
  order: readonly Step[]
  outputs: Record<string, string>
  index: number
  error?: string
  timedOut?: boolean
  stopped?: boolean
}

export function begin(graph: Graph, target?: string): Run {
  const all = ordered(graph)
  // Walk the sorted graph backwards to include only the requested step and its dependencies.
  const required = all.reduceRight(
    (ids, node) =>
      ids.includes(node.id) ? [...ids, ...dependencies(graph, node.id).map((n) => n.id)] : ids,
    target ? [target] : [],
  )
  const order = target ? all.filter((n) => required.includes(n.id)) : all
  return { graph, target, order, outputs: {}, index: 0 }
}

function checklistRows(input: string) {
  const lines = input
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
  const hasBullets = lines.some((line) => /^•\s/.test(line))
  return lines.map((line, index) => {
    // Keep a model's introduction separate from its findings. Direct inputs can be plain text.
    if (/^•\s/.test(line)) return line.replace(/^•\s+/, "☐ ")
    if (hasBullets || (index < lines.length - 1 && /[:：]$/.test(line))) return line
    return "☐ " + line
  })
}

function evaluate(node: Step, inputs: string[]) {
  const text = node.text.trim()
  if (!node.label.trim() || !text) return { error: "Enter a name and content for this node." }
  if (node.kind === "input") return { value: text }
  if (!inputs.length) return { error: "Connect an input before running this node." }
  if (node.fail) return { timedOut: true, error: "The local simulation timed out. Retry to resume here." }
  if (node.kind === "output") {
    const lines = node.format === "checklist" ? inputs.flatMap(checklistRows) : inputs
    return { value: text + "\n" + lines.join("\n") }
  }
  const summary = inputs
    .map((input) => "• " + input.split(/(?<=[.!?])\s+|(?<=[。！？])\s*|\n/)[0])
    .join("\n")
  const marker = "{{input}}"
  const offset = text.indexOf(marker)
  if (offset < 0) return { value: text + "\n" + summary }
  // Keep every generated bullet on its own line, even in a one-line template.
  const before = text.slice(0, offset).trimEnd()
  const after = text.slice(offset + marker.length).trimStart()
  return { value: [before, summary, after].filter(Boolean).join("\n") }
}

export function advance(run: Run): Run {
  const node = run.order[run.index]
  const inputs = dependencies(run.graph, node.id).map((n) => run.outputs[n.id])
  const result = evaluate(node, inputs)
  if (result.error) return { ...run, ...result }
  return { ...run, index: run.index + 1, outputs: { ...run.outputs, [node.id]: result.value! } }
}

export function status(run: Run | undefined, id: string): TraceSpan["status"] | "idle" {
  if (!run || !run.order.some((n) => n.id === id)) return "idle"
  if (run.outputs[id] !== undefined) return "complete"
  if (run.stopped || run.order[run.index]?.id !== id) return "pending"
  return run.error ? "error" : "running"
}

export function spans(graph: Graph, run: Run): TraceSpan[] {
  return run.order.map((node, index) => {
    const state = status(run, node.id)
    return {
      id: node.id,
      name: node.label || kinds[node.kind],
      status: state === "idle" ? "pending" : state,
      startMs: Math.min(index, run.index) * tickMs,
      durationMs: state === "complete" || state === "error" ? tickMs : 0,
      details:
        run.outputs[node.id] ??
        (state === "error"
          ? run.error
          : dependencies(graph, node.id)
              .map((n) => n.label)
              .join(", ")),
    }
  })
}
