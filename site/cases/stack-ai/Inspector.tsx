import { useEffect, useRef, useState } from "react"
import { AdaptiveHeight, Button, Field, Input, RunTrace, Segmented, Switch, Textarea } from "@limo-ui/react"
import {
  AlertCircle,
  Check,
  Copy,
  Database,
  FileText,
  Focus,
  ArrowLeft,
  Play,
  Trash2,
  X,
} from "lucide-react"
import { useStackLocale } from "./locale"
import { icons } from "./Canvas"
import { dependencies, kinds, spans, type Graph, type Run, type Step } from "./workflow"

interface Props {
  graph: Graph
  node: Step
  change: (graph: Graph) => void
  choose: (id: string) => void
  test: (id: string) => void
  locate: (id: string) => void
  running: boolean
  run?: Run
  panel: string
  show: (panel: string) => void
}

const panels = [
  { value: "setup", label: "Configure" },
  { value: "data", label: "Test data" },
  { value: "results", label: "Results" },
]

function update({ change, graph }: Props, node: Step, values: Partial<Step>) {
  change({ ...graph, nodes: graph.nodes.map((n) => (n.id === node.id ? { ...n, ...values } : n)) })
}

function Inputs({ props, focus }: { props: Props; focus: () => void }) {
  const { t, step } = useStackLocale()
  const { graph, node, choose, change, running } = props
  const inputs = dependencies(graph, node.id)
  function disconnect(id: string) {
    focus()
    change({ ...graph, edges: graph.edges.filter((e) => e.from !== id || e.to !== node.id) })
  }
  return (
    <div>
      <div className="sa-inspect-label">
        {t("Inputs")} <span>{inputs.length}</span>
      </div>
      <div className="sa-chips">
        {inputs.length === 0 && <p>{t("Choose a source port, then select this node.")}</p>}
        {inputs.map((input) => {
          const Icon = icons[input.kind]
          const label = step(input).label || t("Untitled")
          return (
            <span className="sa-chip" key={input.id} data-kind={input.kind}>
              <button
                type="button"
                aria-label={t("Edit ") + label}
                title={label}
                onClick={() => {
                  choose(input.id)
                  focus()
                }}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
              <button
                type="button"
                aria-label={t("Disconnect ") + label}
                title={t("Disconnect ") + label}
                disabled={running}
                onClick={() => disconnect(input.id)}
              >
                <X size={13} />
              </button>
            </span>
          )
        })}
      </div>
    </div>
  )
}

function Content({ props }: { props: Props }) {
  const { t, step } = useStackLocale()
  const { node, running } = props
  const patch = (values: Partial<Step>) => update(props, node, values)
  return (
    <>
      <Field
        label={t(({ input: "Input text", model: "Prompt", output: "Heading" } as const)[node.kind])}
        description={
          node.kind === "model" ? (
            <>
              {t("The simulator places the first sentence of each input at ")}
              <code>{"{{input}}"}</code>
              {t(" or appends them.")}
            </>
          ) : undefined
        }
      >
        <Textarea
          rows={node.kind === "input" ? 6 : 3}
          maxLength={1000}
          value={step(node).text}
          disabled={running}
          onValueChange={(text) => patch({ text, textEdited: true })}
        />
      </Field>
      {node.kind === "output" && (
        <div>
          <div className="sa-inspect-label">{t("Output format")}</div>
          <Segmented
            aria-label={t("Output format")}
            options={[
              { value: "brief", label: t("Brief") },
              { value: "checklist", label: t("Checklist") },
            ]}
            value={node.format ?? "brief"}
            disabled={running}
            onValueChange={(format) => patch({ format: format === "checklist" ? "checklist" : "brief" })}
          />
        </div>
      )}
      {node.kind === "model" && (
        <div className="sa-simulation">
          <Switch
            label={t("Fail next attempt")}
            disabled={running}
            checked={!!node.fail}
            onCheckedChange={(fail) => patch({ fail })}
          />
          <p>{t("Simulate one timeout to test retry.")}</p>
        </div>
      )}
    </>
  )
}

function Setup({ props, focusName }: { props: Props; focusName: { current: boolean } }) {
  const { t, text, step } = useStackLocale()
  const { node, graph, change, choose, running, test } = props
  const name = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (focusName.current) name.current?.focus()
  }, [focusName])
  const Icon = icons[node.kind]
  function remove() {
    const nodes = graph.nodes.filter((n) => n !== node)
    change({ nodes, edges: graph.edges.filter((e) => e.from !== node.id && e.to !== node.id) })
    choose(nodes[0].id)
    name.current?.focus()
  }
  return (
    <div className="sa-stack" data-kind={node.kind}>
      <div className="sa-row sa-node-heading">
        <span className="sa-icon">
          <Icon size={18} />
        </span>
        <strong>{text(kinds[node.kind])}</strong>
        <code>{node.id}</code>
        <Button
          variant="ghost"
          iconOnly
          size="sm"
          aria-label={t("Delete node")}
          title={t("Delete node")}
          disabled={running || graph.nodes.length === 1}
          onClick={remove}
        >
          <Trash2 size={15} />
        </Button>
      </div>
      <Field label={t("Node name")}>
        <Input
          ref={name}
          value={step(node).label}
          maxLength={50}
          disabled={running}
          onValueChange={(label) => update(props, node, { label, labelEdited: true })}
        />
      </Field>
      {node.kind !== "input" && <Inputs props={props} focus={() => name.current?.focus()} />}
      <Content props={props} />
      <Button className="sa-step-test" variant="secondary" disabled={running} onClick={() => test(node.id)}>
        <Play size={14} /> {t("Test step")}
      </Button>
    </div>
  )
}

function Samples({ props }: { props: Props }) {
  const { t, step } = useStackLocale()
  const inputs = props.graph.nodes.filter((node) => node.kind === "input")
  return (
    <div className="sa-stack">
      <div>
        <strong className="sa-row">
          <Database size={16} />
          {t("Workflow inputs")}
        </strong>
        <p>
          {inputs.length
            ? t("Changes apply to the input nodes and clear the last run.")
            : t("Add a text input on the canvas to provide sample data.")}
        </p>
      </div>
      {inputs.map((n) => (
        <Field key={n.id} label={step(n).label || n.id}>
          <Textarea
            disabled={props.running}
            rows={4}
            maxLength={1000}
            value={step(n).text}
            onValueChange={(text) => update(props, n, { text, textEdited: true })}
          />
        </Field>
      ))}
    </div>
  )
}

function Output({ node, text, language }: { node: Step; text: string; language?: Run["locale"] }) {
  const { t, text: localize } = useStackLocale()
  const [message, setMessage] = useState("")
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(""), 2500)
    return () => clearTimeout(timer)
  }, [message])
  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setMessage("Copied")
    } catch {
      setMessage("Copy unavailable. Select the text to copy it.")
    }
  }
  return (
    <div className="sa-output">
      <div className="sa-row">
        <strong lang={language}>{node.label}</strong>
        <Button
          variant="ghost"
          size="sm"
          iconOnly
          aria-label={t("Copy ") + node.label}
          title={t("Copy output")}
          onClick={copy}
        >
          {message === "Copied" ? <Check size={15} /> : <Copy size={15} />}
        </Button>
      </div>
      <div role="status">{localize(message)}</div>
      <div className="sa-value" lang={language}>
        {text}
      </div>
    </div>
  )
}

function Results({ run, choose, locate, show }: Props) {
  const { t, text, locale } = useStackLocale()
  if (!run)
    return (
      <div className="sa-stack sa-inspect-empty">
        <FileText size={28} />
        <strong>{t("No runs yet")}</strong>
        <p>{t("Review your inputs, then run the workflow or test one step.")}</p>
        <Button variant="secondary" size="sm" onClick={() => show("data")}>
          {t("Review test data")}
        </Button>
      </div>
    )
  const current = run.order[run.index]
  const outputs = run.order.filter(
    (n) => (run.target ? n.id === run.target : n.kind === "output") && run.outputs[n.id],
  )
  const trace = spans(run.graph, run).map((span) => ({
    ...span,
    details: (
      <>
        <div className="sa-value" lang={span.status === "error" ? undefined : run.locale}>
          {span.status === "error" && typeof span.details === "string" ? text(span.details) : span.details}
        </div>
        <Button size="sm" variant="secondary" onClick={() => locate(span.id)}>
          <Focus size={14} />
          {t("Show on canvas")}
        </Button>
      </>
    ),
  }))
  return (
    <div className="sa-stack">
      <div>
        <div className="sa-row sa-run-count">
          <strong>{t(run.target ? "Step test" : "Workflow run")}</strong>
          <span>
            {locale === "zh-CN"
              ? `已完成 ${run.index}/${run.order.length}`
              : `${run.index} of ${run.order.length} complete`}
          </span>
        </div>
        <div className="sa-progress" aria-hidden="true">
          {run.order.map((step, index) => (
            <i
              key={step.id}
              data-state={
                index < run.index
                  ? "complete"
                  : index !== run.index || run.stopped
                    ? "pending"
                    : run.error
                      ? "error"
                      : "running"
              }
            />
          ))}
        </div>
        {current && !run.error && (
          <p>
            {t(run.stopped ? "Stopped before completing " : "Running ")}
            {current.label || current.id}
          </p>
        )}
      </div>
      {run.error && (
        <div className="sa-error" role="alert">
          <strong className="sa-row">
            <AlertCircle size={16} />
            {current.label || t("Untitled")}
          </strong>
          <p>{text(run.error)}</p>
          <div className="sa-row">
            <Button size="sm" variant="secondary" onClick={() => choose(current.id)}>
              {t("Edit node")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => locate(current.id)}>
              {t("Locate")}
            </Button>
          </div>
        </div>
      )}
      {!!outputs.length && (
        <section className="sa-stack" aria-label={t("Output preview")}>
          {outputs.map((node) => (
            <Output node={node} text={run.outputs[node.id]} language={run.locale} key={node.id} />
          ))}
        </section>
      )}
      {!outputs.length && !current && <p>{t("Add an output node to collect a preview.")}</p>}
      <RunTrace title={t("Run trace")} spans={trace} />
    </div>
  )
}

export function Inspector(props: Props & { returnToCanvas: () => void }) {
  const { t, text } = useStackLocale()
  const edit = useRef(false)
  const scroll = useRef<HTMLDivElement>(null)
  const tabs = useRef<HTMLDivElement>(null)
  const focusTab = useRef(false)
  function openPanel(action: () => void) {
    // The action removes its own trigger. Keep keyboard focus inside the inspector.
    focusTab.current = true
    action()
  }
  useEffect(() => {
    if (focusTab.current)
      tabs.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus()
    focusTab.current = false
    edit.current = false
    if (scroll.current) scroll.current.scrollTop = 0
  }, [props.panel, props.node.id])
  function editFailed(id: string) {
    edit.current = true
    props.choose(id)
  }
  return (
    <aside className="sa-inspector" aria-label={t("Inspector")} tabIndex={-1}>
      <div className="sa-row sa-inspector-tabs">
        <Segmented
          ref={tabs}
          aria-label={t("Inspector view")}
          options={panels.map((panel) => ({ ...panel, label: text(panel.label) }))}
          value={props.panel}
          onValueChange={props.show}
        />
        <Button
          className="sa-jump"
          variant="secondary"
          title={t("Back to canvas")}
          aria-label={t("Back to canvas")}
          onClick={props.returnToCanvas}
        >
          <ArrowLeft size={15} /> {t("Canvas")}
        </Button>
      </div>
      <div className="sa-scroll" ref={scroll}>
        <AdaptiveHeight>
          {props.panel === "setup" ? (
            <Setup props={{ ...props, test: (id) => openPanel(() => props.test(id)) }} focusName={edit} />
          ) : props.panel === "data" ? (
            <Samples props={props} />
          ) : (
            <Results {...props} show={(panel) => openPanel(() => props.show(panel))} choose={editFailed} />
          )}
        </AdaptiveHeight>
      </div>
    </aside>
  )
}
