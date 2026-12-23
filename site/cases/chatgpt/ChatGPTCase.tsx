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
  Dialog,
  useRowSelection,
  Button,
  ConversationHistory,
  CopyButton,
  Drawer,
  DropdownMenu,
  type ChatMessage,
} from "@limo-ui/react"
import {
  Plus,
  X,
  Paperclip,
  PanelLeft,
  Search,
  ChevronDown,
  Clipboard,
  CodeXml,
  Menu,
  Palette,
  SquarePen,
} from "lucide-react"
import { Mark, Reply, type Rate, type SwitchView } from "./Reply"
import { type PaletteFile, readPalette, palettes, type Format } from "./palettes"
import { initialWorkspace, reduceWorkspace, transcript, type Thread, type Turn } from "./workspace"
import "./chatgpt.css"

function messages(
  turns: readonly Turn[],
  rate: Rate,
  retry: () => void,
  switchView: SwitchView,
): ChatMessage[] {
  return turns.flatMap((turn, index): ChatMessage[] => [
    {
      id: "question-" + index,
      role: "user",
      content: (
        <>
          {turn.file && (
            <span className="folio-used">
              <Paperclip size={14} aria-hidden />
              {turn.file.name}
            </span>
          )}
          {turn.prompt}
        </>
      ),
    },
    {
      id: "reply-" + turn.id,
      role: "assistant",
      content: (
        <Reply
          switchView={switchView}
          turn={turn}
          rate={rate}
          retry={index === turns.length - 1 ? retry : undefined}
        />
      ),
    },
  ])
}

function Suggestions({ suggest }: { suggest: (prompt: string) => void }) {
  return (
    <div className="folio-welcome">
      <Mark />
      <h2>What are we designing?</h2>
      <p>Describe a mood or setting for your palette.</p>
      <div className="folio-ideas">
        {palettes.slice(1, 4).map(({ prompt, title, colors }) => (
          <Button key={title} variant="secondary" onClick={() => suggest(prompt)}>
            <span className="folio-dot">
              {colors.slice(0, 3).map((hex) => (
                <i key={hex} style={{ background: hex }} />
              ))}
            </span>
            {title}
          </Button>
        ))}
      </div>
    </div>
  )
}

function Attachment({
  file,
  change,
  pending,
  setPending,
}: {
  file?: PaletteFile
  change: (file?: PaletteFile) => void
  pending: boolean
  setPending: (value: boolean) => void
}) {
  const picker = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")

  async function select(selected: File) {
    setPending(true)
    setError("")
    try {
      const next = await readPalette(selected)
      if (picker.current) change(next)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not read this file.")
    } finally {
      if (picker.current) setPending(false)
    }
  }
  return (
    <>
      <input
        hidden
        type="file"
        ref={picker}
        aria-label="Palette file"
        accept=".css,.json,.txt"
        onChange={(event) => {
          const selected = event.target.files?.[0]
          event.target.value = ""
          if (selected) void select(selected)
        }}
      />
      <button
        type="button"
        className="folio-attach"
        title="Attach a local CSS, JSON or TXT palette (up to 32 KB)"
        aria-label="Attach palette"
        disabled={pending}
        onClick={() => picker.current?.click()}
      >
        <Plus size={20} aria-hidden />
      </button>
      {(pending || error || file) && (
        <div className="folio-file">
          {pending ? (
            <span role="status">Reading palette…</span>
          ) : error ? (
            <span role="alert">
              {error}
              {file && " Still attached: " + file.name}
            </span>
          ) : (
            <>
              <Paperclip size={14} aria-hidden />
              <span>{file?.name}</span>
              {file?.values.map((hex) => (
                <i key={hex} title={hex} style={{ background: hex }} />
              ))}
            </>
          )}
          {!pending && (
            <button
              type="button"
              aria-label={error ? "Dismiss error" : "Remove palette"}
              onClick={() => (error ? setError("") : change())}
            >
              <X size={15} aria-hidden />
            </button>
          )}
        </div>
      )}
    </>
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

function History({
  threads,
  current,
  open,
  search,
}: {
  threads: readonly Thread[]
  current: string
  open: (id?: string) => void
  search: () => void
}) {
  const rows = useRef<HTMLDivElement>(null)
  useRowSelection(rows, '[aria-current="true"]', current, threads)
  return (
    <>
      <Button className="folio-new" variant="ghost" onClick={() => open()}>
        <SquarePen size={17} aria-hidden />
        New chat
      </Button>
      <Button className="folio-search" variant="ghost" onClick={search}>
        <Search size={17} aria-hidden />
        Search chats<kbd aria-hidden>⌘ K</kbd>
      </Button>
      <nav className="folio-recent" aria-label="Conversation history">
        <div ref={rows}>
          {threads.map((t, i) => (
            <div key={t.id}>
              {threads[i - 1]?.period !== t.period && <h2>{t.period}</h2>}
              <Button
                variant="ghost"
                aria-current={t.id === current || undefined}
                onClick={() => open(t.id)}
              >
                <span>{threadName(t)}</span>
              </Button>
            </div>
          ))}
        </div>
      </nav>
    </>
  )
}

function threadName(thread: Thread) {
  return thread.turns.length
    ? thread.title
    : "Draft · " + (thread.draft || thread.file?.name || "").slice(0, 35)
}

function snippet(thread: Thread, query: string) {
  const text = [
    thread.draft,
    thread.file?.name,
    ...thread.turns.flatMap((t) => [
      t.prompt,
      transcript(t),
      t.file?.name,
      t.state === "done" && !t.file ? t.answer.palette.notes : "",
    ]),
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
  const match = text.toLowerCase().indexOf(query.trim().toLowerCase())
  return match > 16 ? "…" + text.slice(match - 16) : text
}

// Some mobile keyboards shrink only the visual viewport. Keep pinch zoom native.
function useChatViewport() {
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    const viewport = window.visualViewport
    const root = section.current
    if (!viewport || !root) return
    function resize() {
      if (!viewport || !root) return
      if (viewport.scale !== 1 || viewport.height >= window.innerHeight - 1) {
        root.style.removeProperty("max-height")
        return
      }
      const available = viewport.height + viewport.offsetTop - root.getBoundingClientRect().top
      root.style.maxHeight = Math.max(0, available) + "px"
    }
    resize()
    viewport.addEventListener("resize", resize)
    viewport.addEventListener("scroll", resize)
    return () => {
      viewport.removeEventListener("resize", resize)
      viewport.removeEventListener("scroll", resize)
    }
  }, [])
  return section
}

export function ChatGPTCase() {
  const [state, dispatch] = useReducer(reduceWorkspace, undefined, initialWorkspace)
  const [pending, setPending] = useState(false)
  const [query, setQuery] = useState("")
  const section = useChatViewport()
  const [searching, setSearching] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    function shortcut(e: globalThis.KeyboardEvent) {
      if (
        !(e.metaKey || e.ctrlKey) ||
        e.key.toLowerCase() !== "k" ||
        e.isComposing ||
        e.defaultPrevented ||
        !(e.target instanceof HTMLElement) ||
        (e.target !== document.body && !section.current?.contains(e.target)) ||
        document.querySelector('[role="dialog"]:not([data-ending-style])')
      )
        return
      e.preventDefault()
      setSearching(true)
    }
    document.addEventListener("keydown", shortcut)
    return () => document.removeEventListener("keydown", shortcut)
  }, [])
  const input = useRef<HTMLInputElement>(null)
  const find = useCallback((node: HTMLDivElement | null) => {
    input.current = node?.querySelector("input") ?? null
  }, [])
  const toggleRef = useRef<HTMLButtonElement>(null)
  const restoreToggle = useRef(false)
  useLayoutEffect(() => {
    if (restoreToggle.current) toggleRef.current?.focus()
    restoreToggle.current = false
  }, [collapsed])
  const [drawer, setDrawer] = useState(false)
  const thread = state.threads.find((t) => t.id === state.current)!
  const last = thread.turns.at(-1)
  const running = last?.state === "writing" ? last.id : undefined
  const focusInput = useCallback(() => section.current?.querySelector("textarea")?.focus(), [])
  useEffect(() => {
    if (running === undefined) return
    const timer = window.setInterval(() => dispatch({ type: "tick", id: running }), 132)
    return () => window.clearInterval(timer)
  }, [running])
  const positions = useRef(new Map<string, number>())
  const previousId = useRef(thread.id)
  useLayoutEffect(() => {
    if (previousId.current !== thread.id) {
      focusInput()
      const log = section.current?.querySelector<HTMLElement>('[role="log"]')
      const top = positions.current.get(thread.id)
      if (log && top !== undefined) {
        log.scrollTop = top
        log.dispatchEvent(new Event("scroll"))
      }
    }
    previousId.current = thread.id
  }, [thread.id, focusInput])
  const retry = useCallback(() => {
    dispatch({ type: "retry" })
    focusInput()
  }, [focusInput])
  const rate = useCallback<Rate>((id, rating) => dispatch({ type: "rate", id, rating }), [])
  const switchView = useCallback<SwitchView>((id, source) => dispatch({ type: "source", id, source }), [])
  const chat = useMemo(
    () => messages(thread.turns, rate, retry, switchView),
    [thread.turns, rate, retry, switchView],
  )
  const open = (id?: string) => {
    const log = section.current?.querySelector<HTMLElement>('[role="log"]')
    if (log && log.scrollHeight - log.clientHeight - log.scrollTop > 24)
      positions.current.set(thread.id, log.scrollTop)
    else positions.current.delete(thread.id)
    setQuery("")
    if (id !== thread.id) setPending(false)
    setSearching(false)
    setDrawer(false)
    dispatch({ type: "open", id })
    if (id === thread.id) focusInput()
  }
  const threads = state.threads.filter((t) => t.turns.length || t.file || t.draft.trim())
  const history = (
    <History
      threads={threads}
      current={thread.id}
      open={open}
      search={() => {
        setDrawer(false)
        setSearching(true)
      }}
    />
  )
  const toggle = (
    <Button
      variant="ghost"
      iconOnly
      aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
      ref={toggleRef}
      onClick={() => {
        restoreToggle.current = true
        setCollapsed(!collapsed)
      }}
    >
      <PanelLeft size={18} aria-hidden />
    </Button>
  )
  const suggest = (prompt: string) => {
    dispatch({ type: "draft", text: [thread.draft, prompt].filter(Boolean).join("\n") })
    requestAnimationFrame(focusInput)
  }
  return (
    <section className="folio-case" aria-label="Folio palette assistant" ref={section}>
      <Dialog
        ref={find}
        title="Search chats"
        open={searching}
        initialFocus={input}
        onOpenChange={(value) => {
          setSearching(value)
          setQuery("")
        }}
        className="folio-find"
      >
        <div
          onInput={(e) => {
            if (e.target instanceof HTMLInputElement) setQuery(e.target.value)
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQuery("")
            if (e.key === "Enter" && e.target === input.current && !e.nativeEvent.isComposing) {
              e.preventDefault()
              e.currentTarget.querySelector<HTMLButtonElement>("li button")?.click()
            }
          }}
        >
          <ConversationHistory
            currentId={thread.id}
            onSelect={open}
            items={
              searching
                ? threads.map((t) => ({ id: t.id, title: threadName(t), detail: snippet(t, query) }))
                : []
            }
          />
        </div>
      </Dialog>
      <aside className="folio-side" hidden={collapsed}>
        <div className="folio-name">
          <Mark />
          Folio {!collapsed && toggle}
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
          {collapsed && <div className="folio-expand">{toggle}</div>}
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
          disabled={pending}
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
            <>
              <Attachment
                file={thread.file}
                pending={pending}
                setPending={setPending}
                change={(file) => {
                  dispatch({ type: "attach", file })
                  requestAnimationFrame(focusInput)
                }}
              />
              <ComposerActions
                format={thread.format}
                change={(format) => dispatch({ type: "format", format })}
                suggest={suggest}
              />
            </>
          }
        />
        <div className="folio-note">Inspired by ChatGPT · Local simulation</div>
      </div>
    </section>
  )
}
