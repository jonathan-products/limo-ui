import { useRef, useState, useLayoutEffect } from "react"
import { Button, Segmented } from "@limo-ui/react"
import { Monitor, Smartphone, Maximize2, Minimize2, MessageSquare, X } from "lucide-react"
import { Conversation } from "./Conversation"
import { Dashboard } from "./Dashboard"
import { Files, History } from "./Workspace"
import { useBuilder, type Builder } from "./builder"
import "./v0.css"

const tabs = [
  { value: "preview", label: "Preview" },
  { value: "code", label: "Code" },
  { value: "history", label: "History" },
]

function Notice({ state, chat }: { state: Builder; chat: () => void }) {
  const { build, shown, latest, running } = state
  if (build)
    return (
      <div className="vb-notice vb-row" role="status">
        <span>
          {running ? "Generating" : build.paused ? "Paused" : "Check request"} · from {build.base.id}
        </span>
        <Button size="sm" variant="ghost" onClick={chat}>
          Open chat
        </Button>
      </div>
    )
  if (shown !== latest)
    return (
      <div className="vb-notice vb-row">
        <span>Viewing {shown.id} · edits start here</span>
        <Button size="sm" variant="ghost" onClick={() => state.select(latest.id)}>
          Latest {latest.id}
        </Button>
      </div>
    )
  return null
}

export function V0Case() {
  const state = useBuilder()
  const { shown } = state
  const [tab, setTab] = useState("preview")
  const [file, setFile] = useState("design.json")
  const [narrow, resize] = useState(false)
  const [expanded, expand] = useState(false)
  const [chat, toggle] = useState(false)
  const host = useRef<HTMLElement>(null)
  const pendingFocus = useRef<"preview" | "chat" | null>(null)
  const completed = useRef(state.versions.length)
  const scope = useRef<HTMLDivElement>(null)
  function openChat() {
    pendingFocus.current = "chat"
    expand(false)
    toggle(true)
  }
  function reveal(id?: string) {
    if (id) state.select(id)
    pendingFocus.current = "preview"
    toggle(false)
    setTab("preview")
  }
  function restore() {
    state.rollBack()
    reveal()
  }
  useLayoutEffect(() => {
    if (completed.current !== state.versions.length) {
      completed.current = state.versions.length
      if (chat && state.shown === state.latest) reveal()
    }
    const focus = pendingFocus.current
    if (!focus) return
    pendingFocus.current = null
    const target =
      focus === "chat"
        ? host.current?.querySelector<HTMLElement>(".vb-compose textarea:enabled, .vb-progress button")
        : scope.current
    target?.focus({ preventScroll: true })
  })
  useLayoutEffect(() => {
    if (scope.current) scope.current.scrollTop = 0
  }, [shown.id])
  return (
    <section
      className="vb-studio"
      ref={host}
      aria-label="UI builder"
      data-chat={chat}
      data-expanded={expanded}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return
        if (expanded) expand(false)
        else if (chat) reveal()
      }}
    >
      <Conversation state={state} active={chat} open={reveal} />
      <div className="vb-editor">
        <header className="vb-tools vb-row">
          <Button
            size="sm"
            variant="ghost"
            className="vb-mobile"
            aria-label={chat ? "Close chat" : "Chat"}
            onClick={() => (chat ? reveal() : openChat())}
          >
            {chat ? <X size={16} /> : <MessageSquare size={15} />}Chat
          </Button>
          <Segmented
            aria-label="Workspace view"
            value={tab}
            options={tabs}
            onValueChange={(value) => {
              setTab(value)
              toggle(false)
            }}
          />
          <span className="vb-version" aria-live="polite">
            <i />
            {shown.id}
          </span>
          {tab === "preview" && (
            <div className="vb-devices vb-row">
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                title="Desktop preview"
                aria-label="Desktop preview"
                aria-pressed={!narrow}
                onClick={() => resize(false)}
              >
                <Monitor size={16} />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                title="Mobile preview"
                aria-label="Mobile preview"
                aria-pressed={narrow}
                onClick={() => resize(true)}
              >
                <Smartphone size={16} />
              </Button>
            </div>
          )}
          <Button
            size="sm"
            variant="ghost"
            iconOnly
            className="vb-expand"
            aria-label={expanded ? "Exit expanded view" : "Expand workspace"}
            title={expanded ? "Exit expanded view" : "Expand workspace"}
            onClick={() => expand(!expanded)}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </Button>
        </header>
        <div className="vb-body">
          <Notice state={state} chat={openChat} />
          <div className="vb-stage" data-narrow={narrow} hidden={tab !== "preview"}>
            <div
              className="vb-window"
              ref={scope}
              role="region"
              tabIndex={0}
              aria-label={"Live preview " + shown.id}
            >
              <Dashboard key={shown.id} design={shown.design} />
            </div>
          </div>
          {tab === "code" && <Files shown={shown} file={file} choose={setFile} />}
          {tab === "history" && <History state={state} restore={restore} />}
        </div>
      </div>
    </section>
  )
}
