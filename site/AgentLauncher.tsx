import { useLocale, type Locale } from "./i18n"
import { Menu } from "@base-ui/react/menu"
import { Check, ChevronDown, SquareTerminal } from "lucide-react"
import { useState } from "react"
import antigravityIcon from "./assets/antigravity.svg?inline"
import claudeIcon from "./assets/claude.svg?inline"
import codexIcon from "./assets/codex.svg?inline"
import cursorIcon from "./assets/cursor.svg?inline"
import qoderIcon from "./assets/qoder.svg?inline"
import workbuddyIcon from "./assets/workbuddy.svg?inline"

type Agent = { name: string; icon?: string } & ({ promptUrl: string } | { homeUrl: string })

const codex = { name: "Codex", icon: codexIcon, promptUrl: "codex://new?prompt=" }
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
  // WorkBuddy requires server-side signatures for prefill. Open its home for manual pasting.
  { name: "WorkBuddy", icon: workbuddyIcon, homeUrl: "workbuddy://home" },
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
  const [copyFailed, setCopyFailed] = useState(false)
  const encoded = encodeURIComponent(text)

  function href(agent: Agent) {
    return "homeUrl" in agent ? agent.homeUrl : agent.promptUrl + encoded
  }

  async function prepare(agent: Agent) {
    setCopyFailed(false)
    if (!("homeUrl" in agent)) return
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      setCopyFailed(true)
    }
  }

  return (
    <div className="agent-launcher">
      <Menu.Root>
        <div className="agent-split">
          <a
            className="site-btn agent-main"
            href={href(selected)}
            aria-label={actionLabel(selected, locale)}
            onClick={() => void prepare(selected)}
          >
            <AgentIcon agent={selected} />
            {selected.name}
          </a>
          <Menu.Trigger
            className="site-btn agent-picker"
            aria-label={t("Choose an agent")}
            title={t("Choose an agent")}
          >
            <ChevronDown size={15} aria-hidden="true" />
          </Menu.Trigger>
        </div>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={8} className="limo-positioner">
            <Menu.Popup className="limo-overlay limo-menu agent-menu">
              {agents.map((agent) => (
                <Menu.LinkItem
                  key={agent.name}
                  href={href(agent)}
                  closeOnClick
                  className="limo-action-item"
                  label={agent.name}
                  aria-label={"homeUrl" in agent ? undefined : actionLabel(agent, locale)}
                  onClick={() => {
                    setSelected(agent)
                    void prepare(agent)
                  }}
                >
                  <AgentIcon agent={agent} />
                  <span>{agent.name}</span>
                  {"homeUrl" in agent && <small>{t("Copy & open")}</small>}
                  {agent === selected && <Check className="agent-selected" aria-hidden="true" />}
                </Menu.LinkItem>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <span role="status" className={copyFailed ? "agent-copy-error" : "limo-visually-hidden"}>
        {copyFailed && t("Copy the prompt and paste it into WorkBuddy.")}
      </span>
    </div>
  )
}
