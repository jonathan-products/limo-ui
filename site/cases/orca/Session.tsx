import { AIChat, Button, ResizablePanels, RunTrace, type ChatMessage } from "@limo-ui/react"
import {
  Activity,
  Check,
  ChevronRight,
  CircleAlert,
  Files,
  MessageSquare,
  Rows2,
  Sparkles,
  SquareTerminal,
} from "lucide-react"
import { CommandTerminal } from "./CommandTerminal"
import {
  applied,
  commands,
  failure,
  paths,
  stages,
  status,
  tickets,
  type Controller,
  type Task,
} from "./runtime"

export function activity(t: Task) {
  if (t.phase === "Failed") return failure
  if (t.phase === "Complete") return "Checks passed"
  return (
    (t.phase === "Paused" ? "Paused · " : t.spans.length > 3 ? "Retrying checks · " : "") +
    stages[Math.floor(t.seconds / 3)]
  )
}

function Transcript({ task: t, send }: Controller) {
  const ticket = tickets[t.kind]
  return (
    <div className="oc-reply">
      <strong className="oc-row">
        <Sparkles size={16} />
        {t.model} <span>Agent {String(t.id).padStart(2, "0")}</span>
      </strong>
      <p>
        {t.seconds >= 6
          ? ticket.finding
          : "I’ll inspect " + paths(t)[0] + " and its tests in " + t.branch + "."}
      </p>
      {applied(t) && (
        <>
          <p>{ticket.solution}</p>
          <div className="oc-changes">
            {paths(t).map((path, file) => (
              <button
                key={path}
                className="oc-row"
                onClick={() =>
                  send({ type: "patch", id: t.id, change: { view: "diff", file, inspect: true } })
                }
              >
                <Files size={14} />
                {path}
                <ChevronRight className="oc-end" size={14} />
              </button>
            ))}
          </div>
        </>
      )}
      <button
        className="oc-row oc-outcome"
        data-state={t.phase}
        onClick={() => send({ type: "patch", id: t.id, change: { pane: "trace" } })}
      >
        {t.phase === "Failed" ? (
          <CircleAlert size={15} />
        ) : t.phase === "Complete" ? (
          <Check size={15} />
        ) : (
          <Activity size={15} />
        )}
        {activity(t)} · {t.seconds}s<ChevronRight size={14} />
      </button>
    </div>
  )
}
function Chat(props: Controller) {
  const { task: t, send, online } = props
  const messages: ChatMessage[] = [
    { id: "request", role: "user", content: tickets[t.kind].prompt },
    { id: "reply", role: "assistant", content: <Transcript {...props} /> },
  ]
  const history = t.turns.flatMap(({ question, answer }, i): ChatMessage[] => [
    { id: "q" + i, role: "user", content: question },
    { id: "a" + i, role: "assistant", content: answer },
  ])
  return (
    <AIChat
      messages={[...messages, ...history]}
      label="Ask agent"
      value={t.draft}
      disabled={status(t, online) === "Offline"}
      placeholder="Ask about changes, checks or progress…"
      onValueChange={(draft) => send({ type: "patch", id: t.id, change: { draft: draft.slice(0, 501) } })}
      onSend={(text) => send({ type: "chat", id: t.id, text })}
      actions={
        <span className="oc-row oc-chat-model">
          <span className="oc-model" data-model={t.model}>
            {t.model[0]}
          </span>
          {t.model} · Local simulation
        </span>
      }
    />
  )
}
function Terminal({ task: t, send, online }: Controller) {
  return (
    <CommandTerminal
      label="Local command"
      prompt={t.branch + " ›"}
      lines={t.lines}
      commands={commands}
      value={t.command}
      onValueChange={(command) => send({ type: "patch", id: t.id, change: { command } })}
      onSubmit={(text) => send({ type: "terminal", id: t.id, text })}
      disabled={status(t, online) === "Offline"}
    />
  )
}

const tabs = [
  ["chat", "Chat", MessageSquare],
  ["terminal", "Terminal", SquareTerminal],
  ["trace", "Trace", Activity],
] as const
function SessionHeader({ task: t, send }: Controller) {
  return (
    <div className="oc-row oc-tabs">
      {tabs.map(([pane, label, Icon]) => (
        <button
          className="oc-row"
          key={pane}
          aria-pressed={pane === t.pane}
          onClick={() => send({ type: "patch", id: t.id, change: { pane, inspect: false } })}
        >
          <Icon size={15} />
          {label}
        </button>
      ))}
      <Button
        iconOnly
        size="sm"
        variant="ghost"
        className="oc-end oc-split-btn"
        aria-label={t.split ? "Close split" : "Split terminal"}
        title={t.split ? "Close split" : "Split terminal"}
        aria-pressed={t.split}
        onClick={() =>
          send({
            type: "patch",
            id: t.id,
            change: { split: !t.split, pane: t.pane === "terminal" ? "chat" : t.pane },
          })
        }
      >
        <Rows2 size={16} />
      </Button>
    </div>
  )
}
function Trace({ task: t }: Controller) {
  return (
    <div className="oc-trace">
      <p>{activity(t)}</p>
      <RunTrace title={"Run · " + t.branch} spans={t.spans} />
    </div>
  )
}
export function Session(props: Controller & { compact: boolean }) {
  const { task: t } = props
  const content =
    t.pane === "chat" ? (
      <Chat {...props} />
    ) : t.pane === "terminal" ? (
      <Terminal {...props} />
    ) : (
      <Trace {...props} />
    )
  return (
    <section className="oc-session" aria-label="Agent session">
      <SessionHeader {...props} />
      {t.split && !props.compact ? (
        <ResizablePanels
          orientation="vertical"
          min={40}
          max={70}
          defaultSize={62}
          label="Resize terminal"
          primary={content}
          secondary={
            <div className="oc-lower">
              <span className="oc-row">
                <SquareTerminal size={15} /> {t.pane === "terminal" ? "Chat" : "Terminal"} · {t.branch}
              </span>
              {t.pane === "terminal" ? <Chat {...props} /> : <Terminal {...props} />}
            </div>
          }
        />
      ) : (
        content
      )}
    </section>
  )
}
