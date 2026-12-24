import { useRef, useState, useLayoutEffect } from "react"
import { Button, Segmented } from "@limo-ui/react"
import { Monitor, Smartphone, Maximize2, Minimize2 } from "lucide-react"
import { useV0 } from "./locale"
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

const phoneTabs = [{ value: "chat", label: "Chat" }, ...tabs]

function Notice({ state, chat }: { state: Builder; chat: () => void }) {
  const { t, locale } = useV0()
  const { build, shown, latest, running } = state
  if (build)
    return (
      <div className="vb-notice vb-working vb-row" role="status">
        <span>
          {running ? t("Generating") : build.paused ? t("Paused") : t("Check request")} ·{" "}
          {locale === "zh-CN" ? "基于" : "from"} {build.base.id}
        </span>
        <Button size="sm" variant="ghost" onClick={chat}>
          {t("Open chat")}
        </Button>
      </div>
    )
  if (shown !== latest)
    return (
      <div className="vb-notice vb-row">
        <span>
          {locale === "zh-CN"
            ? `正在查看 ${shown.id} · 基于此版本编辑`
            : `Viewing ${shown.id} · edits start here`}
        </span>
        <Button size="sm" variant="ghost" onClick={() => state.select(latest.id)}>
          {locale === "zh-CN" ? "最新版本" : "Latest"} {latest.id}
        </Button>
      </div>
    )
  return null
}

export function V0Case() {
  const { t, display } = useV0()
  const state = useBuilder()
  const { shown } = state
  const [tab, setTab] = useState("preview")
  const [file, setFile] = useState("design.json")
  const [narrow, resize] = useState(false)
  const [expanded, expand] = useState(false)
  const [chat, toggle] = useState(false)
  const [phone, setPhone] = useState(false)
  const host = useRef<HTMLElement>(null)
  const pendingFocus = useRef<"preview" | "chat" | "tab" | null>(null)
  const completed = useRef(state.versions.length)
  const scope = useRef<HTMLDivElement>(null)
  const tabsRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = host.current!
    function measure() {
      const small = el.clientWidth > 0 && el.clientWidth <= 860
      setPhone(small)
      if (small) expand(false)
      else toggle(false)
    }
    measure()
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure)
      return () => window.removeEventListener("resize", measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  function openChat() {
    pendingFocus.current = "chat"
    expand(false)
    toggle(phone)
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
      if (chat && state.shown === state.latest && !host.current?.querySelector("textarea")?.value) {
        reveal()
        return
      }
    }
    const focus = pendingFocus.current
    if (!focus) return
    pendingFocus.current = null
    const target =
      focus === "tab"
        ? tabsRef.current?.querySelector<HTMLElement>("[data-checked]")
        : focus === "chat"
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
      aria-label={t("UI builder")}
      data-chat={chat}
      data-expanded={expanded}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.defaultPrevented) return
        if (expanded) expand(false)
        else if (chat) {
          toggle(false)
          pendingFocus.current = "tab"
        }
      }}
    >
      <header className="vb-tools vb-row">
        <Segmented
          ref={tabsRef}
          aria-label={t("Workspace view")}
          onKeyDown={(event) => {
            if (chat && event.key === "Tab" && !event.shiftKey) {
              const field = host.current?.querySelector<HTMLElement>(
                ".vb-compose textarea:enabled, .vb-progress button",
              )
              if (field) {
                event.preventDefault()
                field.focus()
              }
            }
          }}
          value={chat ? "chat" : tab}
          options={(phone ? phoneTabs : tabs).map((tab) => ({ ...tab, label: display(tab.label) }))}
          onValueChange={(value) => {
            toggle(value === "chat")
            if (value !== "chat") setTab(value)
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
              title={t("Desktop preview")}
              aria-label={t("Desktop preview")}
              aria-pressed={!narrow}
              onClick={() => resize(false)}
            >
              <Monitor size={16} />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              iconOnly
              title={t("Mobile preview")}
              aria-label={t("Mobile preview")}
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
          aria-label={expanded ? t("Exit expanded view") : t("Expand workspace")}
          title={expanded ? t("Exit expanded view") : t("Expand workspace")}
          onClick={() => expand(!expanded)}
        >
          {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
        </Button>
      </header>
      <Conversation state={state} active={chat} open={reveal} />
      <div className="vb-body">
        <Notice state={state} chat={openChat} />
        <div className="vb-stage" data-narrow={narrow} hidden={tab !== "preview"}>
          <div
            className="vb-window"
            ref={scope}
            role="region"
            tabIndex={0}
            aria-label={t("Live preview") + " " + shown.id}
          >
            <Dashboard key={shown.id} design={shown.design} />
          </div>
        </div>
        {tab === "code" && <Files state={state} file={file} choose={setFile} />}
        {tab === "history" && <History state={state} restore={restore} />}
      </div>
    </section>
  )
}
