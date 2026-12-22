import { useEffect, useRef } from "react"
import { AdaptiveHeight, Button, Field, Input, RunTrace, Segmented, Switch, Textarea } from "@limo-ui/react"
import { Cable, PanelTopOpen, SlidersHorizontal, Trash2, X } from "lucide-react"
import { icons } from "./Canvas"
import { dependencies, kinds, spans, type Graph, type Run, type Step } from "./workflow"

interface Props {
  graph: Graph
  node: Step
  change: (graph: Graph) => void
  choose: (id: string) => void
  running: boolean
  run?: Run
  panel: string
  show: (panel: string) => void
}

function Setup({
  graph,
  node,
  change,
  choose,
  running,
  focusName,
}: Props & { focusName: { current: boolean } }) {
  const name = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (focusName.current) name.current?.focus()
  }, [focusName])
  const patch = (values: Partial<Step>) =>
    change({ ...graph, nodes: graph.nodes.map((n) => (n === node ? { ...n, ...values } : n)) })
  const Icon = icons[node.kind]
  function remove() {
    const nodes = graph.nodes.filter((n) => n !== node)
    change({ nodes, edges: graph.edges.filter((e) => e.from !== node.id && e.to !== node.id) })
    choose(nodes[0].id)
    name.current?.focus()
  }
  return (
    <div className="sa-stack" data-kind={node.kind}>
      <div className="sa-row sa-title">
        <span className="sa-icon">
          <Icon size={19} />
        </span>
        {kinds[node.kind]}
        <Button
          variant="ghost"
          iconOnly
          size="sm"
          aria-label="Delete node"
          disabled={running || graph.nodes.length === 1}
          onClick={remove}
        >
          <Trash2 size={16} />
        </Button>
      </div>
      <Field label="Node name">
        <Input
          ref={name}
          maxLength={50}
          value={node.label}
          disabled={running}
          onValueChange={(label) => patch({ label })}
        />
      </Field>
      {node.kind !== "input" && (
        <Inputs
          graph={graph}
          node={node}
          change={change}
          choose={choose}
          running={running}
          focusName={() => name.current?.focus()}
        />
      )}
      <Field
        label={{ input: "Input text", model: "Prompt", output: "Heading" }[node.kind]}
        description={
          node.kind === "model"
            ? "The local model inserts the first sentence of each input at {{input}}, or appends them."
            : undefined
        }
      >
        <Textarea
          rows={4}
          maxLength={1000}
          value={node.text}
          disabled={running}
          onValueChange={(text) => patch({ text })}
        />
      </Field>
      {node.kind === "model" && (
        <div className="sa-simulation">
          <div className="sa-row sa-label">
            <SlidersHorizontal size={15} />
            Simulation
          </div>
          <Switch
            label="Fail next attempt"
            disabled={running}
            checked={!!node.fail}
            onCheckedChange={(fail) => patch({ fail })}
          />
        </div>
      )}
    </div>
  )
}

function Results({ run, graph, choose }: Props) {
  if (!run) return <p>Run the workflow to preview its outputs and inspect each step.</p>
  const failed = run.order[run.index]
  const outputs = run.order.filter((n) => n.kind === "output" && run.outputs[n.id])
  return (
    <div className="sa-stack">
      {run.error && (
        <div className="sa-error" role="alert">
          <strong>{failed.label || "Untitled"}</strong>
          <p>{run.error}</p>
          <Button size="sm" variant="secondary" onClick={() => choose(failed.id)}>
            Edit node
          </Button>
        </div>
      )}
      {!!outputs.length && (
        <section className="sa-stack" aria-label="Output preview">
          {outputs.map((node) => (
            <div className="sa-output" key={node.id}>
              <strong>{node.label}</strong>
              <p>{run.outputs[node.id]}</p>
            </div>
          ))}
        </section>
      )}
      {!outputs.length && !failed && <p>Add an output node to collect a preview.</p>}
      <RunTrace title="Run trace" spans={spans(graph, run)} />
    </div>
  )
}

export function Inspector(props: Props & { returnToCanvas: () => void }) {
  const edit = useRef(false)
  const scroll = useRef<HTMLDivElement>(null)
  function editFailed(id: string) {
    edit.current = true
    props.choose(id)
  }
  useEffect(() => {
    edit.current = false
    if (scroll.current) scroll.current.scrollTop = 0
  }, [props.panel])
  return (
    <aside className="sa-inspector" aria-label="Inspector" tabIndex={-1}>
      <div className="sa-row sa-inspector-tabs">
        <Segmented
          aria-label="Inspector view"
          options={[
            { value: "setup", label: "Configure" },
            { value: "results", label: "Results" },
          ]}
          value={props.panel}
          onValueChange={props.show}
        />
        <Button
          className="sa-jump"
          variant="secondary"
          iconOnly
          title="Back to canvas"
          aria-label="Back to canvas"
          onClick={props.returnToCanvas}
        >
          <PanelTopOpen size={17} />
        </Button>
      </div>
      <div className="sa-scroll" ref={scroll}>
        <AdaptiveHeight>
          {props.panel === "setup" ? (
            <Setup {...props} focusName={edit} />
          ) : (
            <Results {...props} choose={editFailed} />
          )}
        </AdaptiveHeight>
      </div>
    </aside>
  )
}

function Inputs({
  graph,
  node,
  choose,
  change,
  running,
  focusName,
}: Pick<Props, "graph" | "node" | "choose" | "change" | "running"> & { focusName: () => void }) {
  const inputs = dependencies(graph, node.id)
  return (
    <div>
      <div className="sa-label sa-row">
        <Cable size={15} />
        Inputs
      </div>
      <div className="sa-chips">
        {inputs.length
          ? inputs.map((input) => (
              <span className="sa-chip sa-row" key={input.id}>
                <button
                  type="button"
                  aria-label={"Edit " + input.label}
                  onClick={() => {
                    choose(input.id)
                    focusName()
                  }}
                >
                  {input.label || "Untitled"}
                </button>
                <button
                  type="button"
                  aria-label={"Disconnect " + input.label}
                  disabled={running}
                  onClick={() => {
                    focusName()
                    change({
                      ...graph,
                      edges: graph.edges.filter((e) => e.from !== input.id || e.to !== node.id),
                    })
                  }}
                >
                  <X size={13} />
                </button>
              </span>
            ))
          : "Use a source port to connect an input."}
      </div>
    </div>
  )
}
