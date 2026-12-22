import {
  type KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react"
import {
  AIChat,
  Button,
  ConversationHistory,
  CopyButton,
  Drawer,
  DropdownMenu,
  type ChatMessage,
} from "@limo-ui/react"
import { ChevronDown, Clipboard, CodeXml, Menu, Palette, SquarePen } from "lucide-react"
import { Mark, Reply, type Rate } from "./Reply"
import { palettes, type Format } from "./palettes"
import { initialWorkspace, reduceWorkspace, transcript, type Turn } from "./workspace"
import "./chatgpt.css"

function messages(turns: readonly Turn[], rate: Rate, retry: () => void): ChatMessage[] {
  return turns.flatMap((turn, index): ChatMessage[] => [
    { id: "question-" + index, role: "user", content: turn.prompt },
    {
      id: "reply-" + turn.id,
      role: "assistant",
      content: <Reply turn={turn} rate={rate} retry={index === turns.length - 1 ? retry : undefined} />,
    },
  ])
}

function Suggestions({ suggest }: { suggest: (prompt: string) => void }) {
  return (
    <div className="folio-welcome">
      <Mark />
      <h2>What are we designing?</h2>
      <p>Describe a mood or setting for your palette.</p>
      {palettes.slice(1, 4).map(({ prompt, title, colors }) => (
        <Button key={title} variant="secondary" onClick={() => suggest(prompt)}>
          <span className="folio-dot" style={{ background: colors[1] }} />
          {title}
        </Button>
      ))}
    </div>
  )
}

function ComposerActions({
  format,
  change,
  suggest,
}: {
  format: Format
  change: (format: Format) => void
  suggest: (prompt: string) => void
}) {
  return (
    <>
      <DropdownMenu
        align="start"
        side="top"
        trigger={
          <button type="button">
            <Palette size={16} aria-hidden />
            Ideas
          </button>
        }
        items={palettes.map((p) => ({ id: p.name, label: p.title, onSelect: () => suggest(p.prompt) }))}
      />
      <DropdownMenu
        align="start"
        side="top"
        trigger={
          <button type="button" aria-label={"Output format: " + format}>
            <CodeXml size={16} aria-hidden />
            {format}
            <ChevronDown size={13} className="limo-menu-chevron" aria-hidden />
          </button>
        }
        items={(
          [
            { id: "CSS", label: "CSS variables" },
            { id: "JSON", label: "JSON tokens" },
          ] as const
        ).map((item) => ({ ...item, onSelect: () => change(item.id) }))}
      />
    </>
  )
}

// Native Home scrolls over several frames. An incoming chunk can re-pin the
// log while those first frames are still within AIChat's live-tail threshold.
function readFromStart(event: KeyboardEvent<HTMLElement>) {
  const target = event.target
  if (event.key !== "Home" || !(target instanceof HTMLElement) || target.getAttribute("role") !== "log")
    return
  event.preventDefault()
  target.scrollTop = 0
}

export function ChatGPTCase() {
  const [state, dispatch] = useReducer(reduceWorkspace, undefined, initialWorkspace)
  const [drawer, setDrawer] = useState(false)
  const section = useRef<HTMLElement>(null)
  const thread = state.threads.find((t) => t.id === state.current)!
  const last = thread.turns.at(-1)
  const running = last?.state === "writing" ? last.id : undefined
  const focusInput = useCallback(() => section.current?.querySelector("textarea")?.focus(), [])
  useEffect(() => {
    if (running === undefined) return
    const timer = window.setInterval(() => dispatch({ type: "tick", id: running }), 80)
    return () => window.clearInterval(timer)
  }, [running])
  const previousId = useRef(thread.id)
  useLayoutEffect(() => {
    if (previousId.current !== thread.id) focusInput()
    previousId.current = thread.id
  }, [thread.id, focusInput])
  const retry = useCallback(() => {
    dispatch({ type: "retry" })
    focusInput()
  }, [focusInput])
  const rate = useCallback<Rate>((id, rating) => dispatch({ type: "rate", id, rating }), [])
  const chat = useMemo(() => messages(thread.turns, rate, retry), [thread.turns, rate, retry])
  const open = (id?: string) => {
    setDrawer(false)
    dispatch({ type: "open", id })
    if (id === thread.id) focusInput()
  }
  const history = (
    <>
      <Button className="folio-new" variant="secondary" onClick={() => open()}>
        <SquarePen size={16} aria-hidden />
        New chat
      </Button>
      <ConversationHistory
        currentId={thread.id}
        onSelect={open}
        items={state.threads
          .filter((t) => t.turns.length || t.draft.trim())
          .map((t) => ({ id: t.id, title: t.turns.length ? t.title : "Draft · " + t.draft.slice(0, 35) }))}
      />
    </>
  )
  const suggest = (prompt: string) => {
    dispatch({ type: "draft", text: [thread.draft, prompt].filter(Boolean).join("\n") })
    requestAnimationFrame(focusInput)
  }
  return (
    <section className="folio-case" aria-label="Folio palette assistant" ref={section}>
      <aside className="folio-side">
        <div className="folio-name">
          <Mark />
          Folio
        </div>
        {history}
        <div className="folio-profile">
          <span>JR</span>Jules Reed
        </div>
      </aside>
      <div className="folio-main" onKeyDown={readFromStart}>
        <header className="folio-header">
          <Drawer
            open={drawer}
            onOpenChange={setDrawer}
            side="left"
            title="Folio"
            className="folio-drawer"
            trigger={
              <Button variant="ghost" iconOnly aria-label="Open conversations">
                <Menu size={20} aria-hidden />
              </Button>
            }
          >
            {history}
          </Drawer>
          <h1>{thread.title}</h1>
          <CopyButton
            key={thread.id + "-" + last?.id}
            disabled={!last || running !== undefined}
            text={
              running !== undefined
                ? ""
                : thread.turns.map((t) => t.prompt + "\n\n" + transcript(t)).join("\n\n")
            }
            size="sm"
            variant="ghost"
            aria-label="Copy chat"
          >
            <Clipboard size={15} aria-hidden />
            <span>Copy chat</span>
          </CopyButton>
        </header>
        <AIChat
          key={thread.id}
          messages={chat}
          value={thread.draft}
          onValueChange={(text) => dispatch({ type: "draft", text })}
          onSend={(prompt) => dispatch({ type: "send", prompt })}
          onStop={() => {
            dispatch({ type: "stop" })
            focusInput()
          }}
          loading={running !== undefined}
          placeholder="Describe a color palette…"
          emptyState={<Suggestions suggest={suggest} />}
          actions={
            <ComposerActions
              format={thread.format}
              change={(format) => dispatch({ type: "format", format })}
              suggest={suggest}
            />
          }
        />
        <div className="folio-note">ChatGPT-inspired demo · Simulated locally</div>
      </div>
    </section>
  )
}
