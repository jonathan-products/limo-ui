import { useLocale, type Locale } from "./i18n"
import { Menu } from "@base-ui/react/menu"
import { Check, ChevronDown, SquareTerminal } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"
import antigravityIcon from "./assets/antigravity.svg?inline"
import claudeIcon from "./assets/claude.svg?inline"
import codexIcon from "./assets/codex.svg?inline"
import cursorIcon from "./assets/cursor.svg?inline"
import qoderIcon from "./assets/qoder.svg?inline"
import workbuddyIcon from "./assets/workbuddy.svg?inline"

type Agent = { name: string; icon?: string } & ({ promptUrl: string } | { homeUrl: string })

const codex = { name: "Codex", icon: codexIcon, promptUrl: "codex://new?prompt=" }
// WorkBuddy requires server-side signatures for prefill. Open its home for manual pasting.
const workbuddy = { name: "WorkBuddy", icon: workbuddyIcon, homeUrl: "workbuddy://home" }
const agents: readonly Agent[] = [
  codex,
  { name: "Claude Code", icon: claudeIcon, promptUrl: "claude://code/new?q=" },
  { name: "Cursor", icon: cursorIcon, promptUrl: "cursor://anysphere.cursor-deeplink/prompt?text=" },
  { name: "VS Code", promptUrl: "vscode://agents/new?prompt=" },
  { name: "Antigravity", icon: antigravityIcon, promptUrl: "antigravity://open?prompt=" },
  {
    name: "Qoder",
    icon: qoderIcon,
    promptUrl: "qoder://aicoding.aicoding-deeplink/chat?mode=agent&isNewChat=true&text=",
  },
  { name: "Zed", promptUrl: "zed://agent?prompt=" },
  { name: "Conductor", promptUrl: "conductor://prompt=" },
  { name: "Pi via Pane", promptUrl: "pane://new?agent=pi&prompt=" },
  workbuddy,
]

function actionLabel(agent: Agent, locale: Locale) {
  if (locale === "zh-CN")
    return "homeUrl" in agent ? `复制提示词并打开 ${agent.name}` : `在 ${agent.name} 中打开`
  return "homeUrl" in agent ? `Copy prompt and open ${agent.name}` : `Open in ${agent.name}`
}

function AgentIcon({ agent }: { agent: Agent }) {
  return agent.icon ? (
    <img
      src={agent.icon}
      width={17}
      height={17}
      alt=""
      data-monochrome={agent.icon === cursorIcon || undefined}
    />
  ) : (
    <SquareTerminal size={17} aria-hidden="true" />
  )
}

export function AgentLauncher({ text }: { text: string }) {
  const { t, locale } = useLocale()
  const [selected, setSelected] = useState<Agent>(codex)
  const [copyResult, setCopyResult] = useState<"copied" | "failed" | null>(null)
  const launcher = useRef<HTMLDivElement>(null)
  const pendingCopy = useRef<symbol | null>(null)
  const encoded = encodeURIComponent(text)

  useLayoutEffect(() => {
    const anchor = launcher.current
    const feedback = anchor?.querySelector<HTMLElement>(".agent-copy-feedback")
    if (!anchor || !feedback) return

    const update = () => {
      const { top, bottom } = anchor.getBoundingClientRect()
      const gap = Number.parseFloat(getComputedStyle(feedback).getPropertyValue("--agent-feedback-gap"))
      const needed = feedback.offsetHeight + gap
      feedback.toggleAttribute("data-above", window.innerHeight - bottom < needed && top >= needed)
    }

    update()
    window.addEventListener("resize", update)
    window.addEventListener("scroll", update, true)
    return () => {
      window.removeEventListener("resize", update)
      window.removeEventListener("scroll", update, true)
    }
  }, [copyResult, locale])

  async function activate(agent: Agent) {
    if (!("homeUrl" in agent)) {
      pendingCopy.current = null
      setCopyResult(null)
      return
    }

    if (pendingCopy.current) return
    const copy = Symbol()
    pendingCopy.current = copy
    setCopyResult(null)

    try {
      await navigator.clipboard.writeText(text)
    } catch {
      if (pendingCopy.current === copy) {
        pendingCopy.current = null
        setCopyResult("failed")
      }
      return
    }

    if (pendingCopy.current !== copy || !launcher.current) return
    pendingCopy.current = null
    setCopyResult("copied")
    const link = document.createElement("a")
    link.href = agent.homeUrl
    link.hidden = true
    document.body.append(link)
    link.click()
    link.remove()
  }

  const mainAction = {
    className: "site-btn agent-main",
    "aria-label": actionLabel(selected, locale),
    onClick: () => void activate(selected),
    children: (
      <>
        <AgentIcon agent={selected} />
        {selected.name}
      </>
    ),
  }

  return (
    <div ref={launcher} className="agent-launcher">
      <Menu.Root>
        <div className="agent-split">
          {"homeUrl" in selected ? (
            <button type="button" {...mainAction} />
          ) : (
            <a href={selected.promptUrl + encoded} {...mainAction} />
          )}
          <Menu.Trigger
            className="site-btn agent-picker"
            aria-label={t("Choose an agent")}
            title={t("Choose an agent")}
          >
            <ChevronDown size={15} aria-hidden="true" />
          </Menu.Trigger>
        </div>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={8} positionMethod="fixed" className="limo-positioner">
            <Menu.Popup className="limo-overlay limo-menu agent-menu">
              {agents.map((agent) => {
                const item = {
                  closeOnClick: true,
                  className: "limo-action-item",
                  label: agent.name,
                  onClick: () => {
                    setSelected(agent)
                    void activate(agent)
                  },
                  children: (
                    <>
                      <AgentIcon agent={agent} />
                      <span>{agent.name}</span>
                      {"homeUrl" in agent && <small>{t("Copy & open")}</small>}
                      {agent === selected && <Check className="agent-selected" aria-hidden="true" />}
                    </>
                  ),
                }
                return "homeUrl" in agent ? (
                  <Menu.Item key={agent.name} {...item} />
                ) : (
                  <Menu.LinkItem
                    key={agent.name}
                    href={agent.promptUrl + encoded}
                    aria-label={actionLabel(agent, locale)}
                    {...item}
                  />
                )
              })}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <span
        role="status"
        className={copyResult === "failed" ? "agent-copy-feedback" : "limo-visually-hidden"}
      >
        {copyResult === "failed" && t("Copy the prompt and paste it into WorkBuddy.")}
        {copyResult === "copied" && t("Copied")}
      </span>
      {copyResult === "copied" && (
        <a className="agent-copy-feedback" href={workbuddy.homeUrl}>
          {t("Open WorkBuddy")}
        </a>
      )}
    </div>
  )
}
