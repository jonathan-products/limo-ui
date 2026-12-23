import { memo } from "react"
import {
  AITask,
  Button,
  CitationClaim,
  CodeBlock,
  Dialog,
  CopyButton,
  InlineCitation,
  ResponseFeedback,
  ToolCallInspector,
  type InspectedToolCall,
  type ResponseRating,
} from "@limo-ui/react"
import { Copy, RefreshCw, Waypoints } from "lucide-react"
import { lookupTicks, transcript, visibleText, type Turn } from "./workspace"

export function Mark() {
  return (
    <svg className="folio-mark" width="26" height="26" viewBox="-15 -15 30 30" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <path
          key={i}
          fill="currentColor"
          transform={`rotate(${36 * i})`}
          d="M-1 -3 Q-6 -8 -2 -14 Q2 -13 1 -3Z"
        />
      ))}
    </svg>
  )
}

function Activity({ turn }: { turn: Turn }) {
  const { palette, format, code } = turn.answer
  const found = turn.progress >= lookupTicks
  const done = turn.state === "done"
  const waiting = turn.state === "stopped" ? "cancelled" : "running"
  const calls: InspectedToolCall[] = [
    {
      id: "find",
      name: "Search notes",
      status: found ? "completed" : waiting,
      input: turn.prompt,
      output: found ? palette.notes : undefined,
    },
    {
      id: "build",
      name: "Build tokens",
      status: done ? "completed" : found ? waiting : turn.state === "stopped" ? "cancelled" : "queued",
      input: found ? palette.name + " → " + format : undefined,
      output: done ? code : undefined,
    },
  ]
  const label = done
    ? "Used 2 tools"
    : turn.state === "stopped"
      ? "Stopped"
      : found
        ? "Building tokens…"
        : "Searching notes…"
  return (
    <Dialog
      title="Tool activity"
      trigger={
        <Button variant="ghost" size="sm" className="folio-tools">
          <Waypoints size={14} aria-hidden />
          {label}
        </Button>
      }
    >
      <AITask
        title={turn.state === "stopped" ? "Stopped" : "Palette generation"}
        steps={calls.map((call) => ({
          id: call.id,
          label: call.name + (call.status === "cancelled" ? " · cancelled" : ""),
          status:
            call.status === "completed" ? "complete" : call.status === "running" ? "running" : "pending",
        }))}
      />
      <ToolCallInspector calls={calls} />
    </Dialog>
  )
}

function Palette({ turn }: { turn: Turn }) {
  return (
    <div className="folio-colors" role="group" aria-label="Copy a color">
      {turn.answer.colors.map(({ hex, label }) => (
        <CopyButton
          key={label}
          text={hex}
          variant="ghost"
          title={"Copy " + hex}
          aria-label={`Copy ${label} ${hex}`}
        >
          <span className="folio-paint" style={{ backgroundColor: hex }} />
          <span>{label}</span>
          <span dir="ltr">{hex}</span>
        </CopyButton>
      ))}
    </div>
  )
}

export type Rate = (id: number, rating: ResponseRating) => void
type ReplyProps = { turn: Turn; rate: Rate; retry?: () => void }

export const Reply = memo(function Reply({ turn, retry, rate }: ReplyProps) {
  const { palette, format, code } = turn.answer
  const done = turn.state === "done"
  const text = visibleText(turn)
  return (
    <div className="folio-reply">
      <div className="folio-byline">
        <Mark />
        Folio
        <Activity turn={turn} />
      </div>
      {text && (
        <p>
          <CitationClaim>
            {text}{" "}
            {done && (
              <InlineCitation
                label={palette.name + " notes"}
                source={{
                  id: palette.name,
                  title: palette.name + " field notes",
                  publisher: "Folio",
                  location: "Local collection",
                  excerpt: palette.notes,
                }}
              />
            )}
          </CitationClaim>
        </p>
      )}
      {done && (
        <>
          <Palette turn={turn} />
          <CodeBlock code={code} language={format} />
        </>
      )}
      {turn.state !== "writing" && (
        <div className="folio-actions">
          {text && (
            <CopyButton
              text={transcript(turn)}
              size="sm"
              iconOnly
              variant="ghost"
              aria-label="Copy response"
              title="Copy response"
            >
              <Copy size={16} aria-hidden />
            </CopyButton>
          )}
          {done && (
            <ResponseFeedback value={turn.rating ?? null} onValueChange={(value) => rate(turn.id, value)} />
          )}
          {retry && (
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              aria-label="Regenerate response"
              title="Regenerate response"
              onClick={retry}
            >
              <RefreshCw size={16} aria-hidden />
            </Button>
          )}
        </div>
      )}
    </div>
  )
})
