import { memo, useState } from "react"
import {
  AITask,
  AdaptiveHeight,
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
import { Eye, CodeXml, Copy, RefreshCw, Waypoints } from "lucide-react"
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

function ActivityDetails({ calls }: { calls: InspectedToolCall[] }) {
  const [selected, setSelected] = useState("find")
  return (
    <ToolCallInspector
      calls={calls}
      value={selected}
      onSelectionChange={setSelected}
      className={selected === "find" ? "folio-lookup" : undefined}
    />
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
      name: turn.file ? "Read palette" : "Search notes",
      status: found ? "completed" : waiting,
      input: turn.file?.name ?? turn.prompt,
      output: found ? (turn.file?.values.join(", ") ?? palette.notes) : undefined,
    },
    {
      id: "build",
      name: "Build tokens",
      status: done ? "completed" : found ? waiting : turn.state === "stopped" ? "cancelled" : "queued",
      input: found
        ? [palette.name, turn.file?.values.join(", "), format].filter(Boolean).join(" → ")
        : undefined,
      output: done ? code : undefined,
    },
  ]
  const label = done
    ? "Used 2 tools"
    : turn.state === "stopped"
      ? "Stopped"
      : found
        ? "2 of 2 · Building " + format + "…"
        : turn.file
          ? "1 of 2 · Reading colors…"
          : "1 of 2 · Searching notes…"
  return (
    <Dialog
      title="Tool activity"
      className="folio-activity"
      trigger={
        <Button variant="ghost" size="sm" className="folio-tools" aria-label={label}>
          <Waypoints size={14} aria-hidden />
          <span>{label}</span>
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
      <ActivityDetails calls={calls} />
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

function Print({ turn }: { turn: Turn }) {
  const { colors, palette } = turn.answer
  const [ink, blue, soft, paper, sun] = colors.map((c) => c.hex)
  return (
    <div
      className="folio-print"
      role="img"
      aria-label={palette.name + " palette preview"}
      style={{ background: paper, color: ink }}
    >
      <div className="folio-caption">
        <small>FIELD JOURNAL</small>
        <strong>{palette.name}</strong>
        <span>Notes from the road</span>
      </div>
      <span className="folio-sun" style={{ background: sun }} />
      <svg viewBox="0 0 430 180" preserveAspectRatio="none" aria-hidden>
        <path
          fill={soft}
          d="M39 134 131 82 164 88 200 73 212 76 242 65 275 88 328 90 390 74 430 78V180H30Z"
        />
        <path
          fill={blue}
          d="M8 166 64 133 104 122 119 112 156 104 188 90 229 104 272 107 301 121 373 84 430 81V180H0Z"
        />
        <path fill={paper} d="M95 136q60-9 132-13l-19-5 120-3-58 6 26 6-115 9 38 4-106 12Z" />
        <g stroke={paper} strokeWidth="1.4" fill="none" opacity=".7">
          <path d="M151 131h45m26 0h28m-88 7h61m-119-10h17m120 10h58m-110 7h65m-33 5h14m30-17h15" />
        </g>
        <path
          fill={ink}
          d="M0 180q65-41 104-40l35 9 37 17 77-12 38-6 24-17 40-16 12-18 22-7 9-14 32-13V180Z"
        />
        <path fill={paper} d="M335 118l8-33h7l8 27Z" />
        <path fill={sun} d="M340 96h12l1 5h-14Z" />
        <path fill={ink} d="M342 100h9l-1-5h-7Zm-1-13h10v-5h-10Z" />
        <path fill={sun} d="M338 82l8-7 8 7Z" />
        <g fill="none" stroke={ink} strokeWidth="1.6" strokeLinecap="round">
          <path d="M134 42q7 0 10 5 2-6 11-7M165 34q5 0 7 3 3-5 8-5M152 55q5-1 7 3 3-4 7-4" />
        </g>
      </svg>
    </div>
  )
}

export type SwitchView = (id: number, source: boolean) => void
function Result({ turn, switchView }: { turn: Turn; switchView: SwitchView }) {
  const source = !!turn.source
  const { format, code } = turn.answer
  return (
    <div className="folio-result">
      <div className="folio-switch">
        <Button size="sm" variant="ghost" aria-pressed={!source} onClick={() => switchView(turn.id, false)}>
          <Eye size={15} aria-hidden />
          Preview
        </Button>
        <Button size="sm" variant="ghost" aria-pressed={source} onClick={() => switchView(turn.id, true)}>
          <CodeXml size={15} aria-hidden />
          Code
        </Button>
        {!source && (
          <CopyButton text={code} variant="ghost" size="sm" aria-label="Copy code">
            <Copy size={14} aria-hidden />
            Copy code
          </CopyButton>
        )}
      </div>
      <AdaptiveHeight>
        {source ? <CodeBlock code={code} language={format} /> : <Print turn={turn} />}
      </AdaptiveHeight>
      <Palette turn={turn} />
    </div>
  )
}

export type Rate = (id: number, rating: ResponseRating) => void
type ReplyProps = { switchView: SwitchView; turn: Turn; rate: Rate; retry?: () => void }

export const Reply = memo(function Reply({ turn, retry, rate, switchView }: ReplyProps) {
  const { palette } = turn.answer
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
                label={turn.file ? "Color source" : palette.name + " notes"}
                source={
                  turn.file
                    ? {
                        id: "file",
                        title: turn.file.name,
                        location: "Local attachment",
                        excerpt: turn.file.values.join(" · "),
                      }
                    : {
                        id: palette.name,
                        title: palette.name + " field notes",
                        publisher: "Folio",
                        location: "Local collection",
                        excerpt: palette.notes,
                      }
                }
              />
            )}
          </CitationClaim>
        </p>
      )}
      <AdaptiveHeight>{done && <Result turn={turn} switchView={switchView} />}</AdaptiveHeight>
      {turn.state === "stopped" && retry && <div className="folio-stop">Regenerate to try again.</div>}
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
