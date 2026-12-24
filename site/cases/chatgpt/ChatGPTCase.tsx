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
import { useLocale, type Locale } from "../../i18n"
import { copy } from "./copy"
import { Mark, Reply, type Rate, type SwitchView } from "./Reply"
import { type PaletteFile, readPalette, palettes, type Format } from "./palettes"
import {
  initialWorkspace,
  reduceWorkspace,
  transcript,
  displayPrompt,
  displayThreadTitle,
  type Thread,
  type Turn,
} from "./workspace"
import "./chatgpt.css"

function messages(
  turns: readonly Turn[],
  rate: Rate,
  retry: () => void,
  switchView: SwitchView,
  locale: Locale,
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
          {displayPrompt(turn, locale)}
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
  const { locale } = useLocale()
  const t = (key: string) => copy(locale, key)
  return (
    <div className="folio-welcome">
      <Mark />
      <h2>{t("What are we designing?")}</h2>
      <p>{t("Describe a mood or setting for your palette.")}</p>
      <div className="folio-ideas">
        {palettes.slice(1, 4).map(({ prompt, title, colors }) => (
          <Button key={title} variant="secondary" onClick={() => suggest(t(prompt))}>
            <span className="folio-dot">
              {colors.slice(0, 3).map((hex) => (
                <i key={hex} style={{ background: hex }} />
              ))}
            </span>
            {t(title)}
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
  const { locale } = useLocale()
  const t = (key: string) => copy(locale, key)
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
        aria-label={t("Palette file")}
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
        title={t("Attach a local CSS, JSON or TXT palette (up to 32 KB)")}
        aria-label={t("Attach palette")}
        disabled={pending}
        onClick={() => picker.current?.click()}
      >
        <Plus size={20} aria-hidden />
      </button>
      {(pending || error || file) && (
        <div className="folio-file">
          {pending ? (
            <span role="status">{t("Reading palette…")}</span>
          ) : error ? (
            <span role="alert">
              {t(error)}
              {file && " " + t("Still attached: ") + file.name}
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
              aria-label={t(error ? "Dismiss error" : "Remove palette")}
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
  const { locale } = useLocale()
  const t = (key: string) => copy(locale, key)
  return (
    <>
      <DropdownMenu
        align="start"
        side="top"
        trigger={
          <button type="button">
            <Palette size={16} aria-hidden />
            {t("Ideas")}
          </button>
        }
        items={palettes.map((p) => ({
          id: p.name,
          label: t(p.title),
          onSelect: () => suggest(t(p.prompt)),
        }))}
      />
      <DropdownMenu
        align="start"
        side="top"
        trigger={
          <button type="button" aria-label={t("Output format: ") + format}>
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
        ).map((item) => ({ ...item, label: t(item.label), onSelect: () => change(item.id) }))}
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
  const { locale } = useLocale()
  const t = (key: string) => copy(locale, key)
  const rows = useRef<HTMLDivElement>(null)
  useRowSelection(rows, '[aria-current="true"]', current, threads)
  return (
    <>
      <Button className="folio-new" variant="ghost" onClick={() => open()}>
        <SquarePen size={17} aria-hidden />
        {t("New chat")}
      </Button>
      <Button className="folio-search" variant="ghost" onClick={search}>
        <Search size={17} aria-hidden />
        {t("Search chats")}
        <kbd aria-hidden>⌘ K</kbd>
      </Button>
      <nav className="folio-recent" aria-label={t("Conversation history")}>
        <div ref={rows}>
          {threads.map((t, i) => (
            <div key={t.id}>
              {threads[i - 1]?.period !== t.period && <h2>{copy(locale, t.period)}</h2>}
              <Button
                variant="ghost"
                aria-current={t.id === current || undefined}
                onClick={() => open(t.id)}
              >
                <span>{threadName(t, locale)}</span>
              </Button>
            </div>
          ))}
        </div>
      </nav>
    </>
  )
}

function threadName(thread: Thread, locale: Locale) {
  return thread.turns.length
    ? displayThreadTitle(thread, locale)
    : copy(locale, "Draft · ") + (thread.draft || thread.file?.name || "").slice(0, 35)
}

function snippet(thread: Thread, query: string, locale: Locale) {
  const text = [
    thread.draft,
    thread.file?.name,
    ...thread.turns.flatMap((t) => [
      displayPrompt(t, locale),
      transcript(t, locale),
      t.file?.name,
      t.state === "done" && !t.file ? copy(locale, t.answer.palette.notes) : "",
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
  const { locale } = useLocale()
  const t = (key: string) => copy(locale, key)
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
    () => messages(thread.turns, rate, retry, switchView, locale),
    [thread.turns, rate, retry, switchView, locale],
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
      aria-label={t(collapsed ? "Show sidebar" : "Hide sidebar")}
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
    <section className="folio-case" aria-label={t("Folio palette assistant")} ref={section}>
      <Dialog
        ref={find}
        title={t("Search chats")}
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
            label={t("Conversation history")}
            currentId={thread.id}
            onSelect={open}
            items={
              searching
                ? threads.map((t) => ({
                    id: t.id,
                    title: threadName(t, locale),
                    detail: snippet(t, query, locale),
                  }))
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
              <Button variant="ghost" iconOnly aria-label={t("Open conversations")}>
                <Menu size={20} aria-hidden />
              </Button>
            }
          >
            {history}
          </Drawer>
          {collapsed && <div className="folio-expand">{toggle}</div>}
          <h1>{displayThreadTitle(thread, locale)}</h1>
          <CopyButton
            key={thread.id + "-" + last?.id}
            disabled={!last || running !== undefined}
            text={
              running !== undefined
                ? ""
                : thread.turns
                    .map((t) => displayPrompt(t, locale) + "\n\n" + transcript(t, locale))
                    .join("\n\n")
            }
            size="sm"
            variant="ghost"
            copiedLabel={t("Copied")}
            errorLabel={t("Copy failed")}
            aria-label={t("Copy chat")}
          >
            <Clipboard size={15} aria-hidden />
            <span>{t("Copy chat")}</span>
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
          placeholder={t("Describe a color palette…")}
          label={t("Message")}
          conversationLabel={t("Conversation")}
          scrollToBottomLabel={t("Jump to latest")}
          newOutputLabel={t("New output")}
          emptyState={<Suggestions suggest={suggest} />}
          actions={
            <>
              <Attachment
                file={thread.file}
                pending={pending}
                setPending={setPending}
                change={(file) => {
                  dispatch({ type: "attach", file, defaultDraft: t("Build a palette from these colors.") })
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
        <div className="folio-note">{t("Inspired by ChatGPT · Local simulation")}</div>
      </div>
    </section>
  )
}
