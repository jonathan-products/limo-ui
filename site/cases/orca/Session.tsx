import { copy } from "./copy"
import { traceLabels } from "./runtimeCopy"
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
import { patches } from "./Inspection"
import { CommandTerminal } from "./CommandTerminal"
import {
  applied,
  commands,
  elapsed,
  runtimeCopy,
  linesFor,
  spansFor,
  turnsFor,
  type Locale,
  paths,
  status,
  type Controller,
  type Task,
} from "./runtime"

function activity(t: Task, online: boolean, locale: Locale) {
  const { failure, stages, passed, phase, retrying } = runtimeCopy(locale)
  if (status(t, online) === "Offline")
    return copy[locale].saved + stages[Math.min(3, Math.floor(t.seconds / 3))]
  if (t.phase === "Failed") return failure
  if (t.phase === "Complete") return passed
  return (
    (t.phase === "Paused" ? phase.Paused + " · " : t.spans.length > 3 ? retrying + " · " : "") +
    stages[Math.floor(t.seconds / 3)]
  )
}

function FileDelta({ task, file }: { task: Task; file: number }) {
  const patch = patches[task.kind][file]
  const before = patch.before.split("\n")
  const after = patch.after.split("\n")
  const added = patch.after.startsWith(patch.before)
    ? after.length - before.length
    : after.filter((line) => !before.includes(line)).length
  const removed = before.filter((line) => !after.includes(line)).length
  return (
    <span aria-hidden className="oc-row oc-end oc-delta">
      <span>+{added}</span>
      {removed > 0 && <span>−{removed}</span>}
    </span>
  )
}
function Transcript({ task: t, send, online, locale }: Controller) {
  const { tickets, seconds } = runtimeCopy(locale)
  const ticket = tickets[t.kind]
  return (
    <div className="oc-reply">
      <strong className="oc-row">
        <Sparkles size={16} />
        {t.model}{" "}
        <span>
          {copy[locale].agent}
          {String(t.id).padStart(2, "0")}
        </span>
      </strong>
      <p>{t.seconds >= 6 ? ticket.finding : copy[locale].inspect(paths(t)[0], t.branch)}</p>
      {applied(t) && (
        <>
          <p>{ticket.solution}</p>
          <div className="oc-changes">
            {paths(t).map((path, file) => (
              <button
                key={path}
                data-destination="file"
                aria-current={t.view === "diff" && !t.paired && t.file === file ? "true" : undefined}
                className="oc-row"
                onClick={() =>
                  send({
                    type: "patch",
                    id: t.id,
                    change: { view: "diff", file, inspect: true, paired: false },
                  })
                }
              >
                <Files size={14} />
                {path}
                <FileDelta task={t} file={file} />
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
        </>
      )}
      <button
        className="oc-row oc-outcome"
        data-state={status(t, online)}
        data-destination="trace"
        onClick={() => send({ type: "patch", id: t.id, change: { pane: "trace" } })}
      >
        {t.phase === "Failed" ? (
          <CircleAlert size={15} />
        ) : t.phase === "Complete" ? (
          <Check size={15} />
        ) : (
          <Activity size={15} />
        )}
        {activity(t, online, locale)} · {elapsed(t)}
        {seconds}
        <ChevronRight size={14} />
      </button>
    </div>
  )
}
function Chat(props: Controller) {
  const { task: t, send, online, locale } = props
  const c = copy[locale],
    { tickets } = runtimeCopy(locale)
  const messages: ChatMessage[] = [
    { id: "request", role: "user", content: tickets[t.kind].prompt },
    { id: "reply", role: "assistant", content: <Transcript {...props} /> },
  ]
  const history = turnsFor(t, locale).flatMap(({ question, answer }, i): ChatMessage[] => [
    { id: "q" + i, role: "user", content: question },
    { id: "a" + i, role: "assistant", content: answer },
  ])
  return (
    <AIChat
      messages={[...messages, ...history]}
      label={c.ask}
      conversationLabel={c.conversation}
      scrollToBottomLabel={c.jump}
      newOutputLabel={c.newOutput}
      value={t.draft}
      disabled={status(t, online) === "Offline"}
      placeholder={status(t, online) === "Offline" ? c.offlinePrompt : c.askHint}
      onValueChange={(draft) => send({ type: "patch", id: t.id, change: { draft: draft.slice(0, 500) } })}
      onSend={(text) => send({ type: "chat", id: t.id, text })}
      actions={
        <span className="oc-row oc-chat-model">
          <span className="oc-model" data-model={t.model}>
            {t.model[0]}
          </span>
          {t.model} ·{" "}
          {t.draft.length >= 425 ? <span role="status">{t.draft.length}/500</span> : c.simulation}
        </span>
      }
    />
  )
}
export function Terminal({ task: t, send, online, locale }: Controller) {
  return (
    <CommandTerminal
      locale={locale}
      label={copy[locale].command}
      prompt={t.branch + " ›"}
      lines={linesFor(t, locale)}
      commands={commands}
      value={t.command}
      onValueChange={(command) =>
        send({ type: "patch", id: t.id, change: { command: command.slice(0, 200) } })
      }
      onSubmit={(text) => send({ type: "terminal", id: t.id, text })}
      disabled={status(t, online) === "Offline"}
    />
  )
}

const tabs = [
  ["chat", MessageSquare],
  ["terminal", SquareTerminal],
  ["trace", Activity],
] as const
function SessionHeader({ task: t, send, locale }: Controller) {
  const c = copy[locale]
  return (
    <div className="oc-row oc-tabs">
      {tabs.map(([pane, Icon]) => (
        <button
          className="oc-row"
          key={pane}
          aria-pressed={pane === t.pane}
          onClick={() => send({ type: "patch", id: t.id, change: { pane, inspect: false } })}
        >
          <Icon size={15} />
          {c[pane]}
        </button>
      ))}
      <Button
        iconOnly
        size="sm"
        variant="ghost"
        className="oc-end oc-split-btn"
        aria-label={t.split ? c.closeSplit : c.split}
        title={t.split ? c.closeSplit : c.split}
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
function Trace({ task: t, online, locale }: Controller) {
  return (
    <div className="oc-trace">
      <p>{activity(t, online, locale)}</p>
      <RunTrace
        title={copy[locale].run + " · " + t.branch}
        labels={locale === "zh-CN" ? traceLabels : undefined}
        spans={spansFor(t, locale).map((span, i) => ({
          ...span,
          keywords: [
            t.spans[i].name + " " + span.status,
            t.spans[i].zh.name + " " + traceLabels.status[span.status],
          ],
        }))}
      />
    </div>
  )
}
export function Session(props: Controller & { compact: boolean }) {
  const { task: t } = props
  const c = copy[props.locale]
  const content =
    t.pane === "chat" ? (
      <Chat {...props} />
    ) : t.pane === "terminal" ? (
      <Terminal {...props} />
    ) : (
      <Trace {...props} />
    )
  return (
    <section className="oc-session" aria-label={c.agentSession} data-split={t.split && !props.compact}>
      <SessionHeader {...props} />
      {t.split && !props.compact ? (
        <ResizablePanels
          orientation="vertical"
          min={40}
          max={70}
          defaultSize={62}
          label={c.resizeTerminal}
          primary={content}
          secondary={
            <div className="oc-lower">
              <span className="oc-row">
                <SquareTerminal size={15} /> {t.pane === "terminal" ? c.chat : c.terminal} · {t.branch}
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
