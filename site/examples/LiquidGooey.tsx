import { useLimoLocale, type LimoLocale, Button, LiquidGooey, LiquidGooeyItem } from "@limo-ui/react"
import { Copy, Mail, Share2, UserPlus } from "lucide-react"
import { useRef, useState, type KeyboardEvent } from "react"

const en = {
  share: "Share",
  copy: "Copy link",
  invite: "Invite",
  email: "Email",
  copied: "Link copied",
  invited: "Invite ready",
  mailed: "Email draft opened",
  intensity: "Intensity",
  pause: "Pause liquid",
  disable: "Disable liquid",
  morphTitle: "Share actions",
  moveTitle: "Workspace view",
  overview: "Overview",
  activity: "Activity",
  members: "Members",
  settings: "Settings",
  morphHint: "Open the share pill to join nearby actions with a liquid bridge.",
  moveHint: "Move the selected view. A liquid tail follows the indicator.",
}
const copy = {
  en,
  "zh-CN": {
    share: "分享",
    copy: "复制链接",
    invite: "邀请",
    email: "邮件",
    copied: "链接已复制",
    invited: "邀请已准备好",
    mailed: "邮件草稿已打开",
    intensity: "强度",
    pause: "暂停液体效果",
    disable: "关闭液体效果",
    morphTitle: "分享操作",
    moveTitle: "工作区视图",
    overview: "概览",
    activity: "动态",
    members: "成员",
    settings: "设置",
    morphHint: "打开分享按钮，让附近的操作以液体桥连接。",
    moveHint: "切换当前视图，液体尾迹会跟随选中指示。",
  },
} satisfies Record<LimoLocale, typeof en>

const views = ["overview", "activity", "members", "settings"] as const

export default function Example() {
  const { locale } = useLimoLocale()
  const t = copy[locale]
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState("")
  const [view, setView] = useState<(typeof views)[number]>("overview")
  const [intensity, setIntensity] = useState(0.74)
  const [paused, setPaused] = useState(false)
  const [disabled, setDisabled] = useState(false)
  const viewButtons = useRef<Array<HTMLButtonElement | null>>([])

  function selectView(next: (typeof views)[number]) {
    setView(next)
    viewButtons.current[views.indexOf(next)]?.focus()
  }

  function onViewKey(event: KeyboardEvent<HTMLDivElement>) {
    const index = views.indexOf(view)
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault()
      selectView(views[(index + 1) % views.length])
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault()
      selectView(views[(index - 1 + views.length) % views.length])
    } else if (event.key === "Home") {
      event.preventDefault()
      selectView(views[0])
    } else if (event.key === "End") {
      event.preventDefault()
      selectView(views[views.length - 1])
    }
  }

  return (
    <div className="liquid-gooey-demo">
      <style>{`
        .liquid-gooey-demo { display: grid; gap: var(--limo-space-5); inline-size: min(100%, 36rem); padding: 6px; }
        .liquid-gooey-demo h3 { margin: 0; font: 600 14px/1.4 var(--limo-font); }
        .liquid-gooey-demo p { margin: 0; color: var(--limo-muted); }
        .liquid-gooey-demo .liquid-gooey-share { max-inline-size: 100%; }
        .liquid-gooey-demo .liquid-gooey-share .limo-liquid-gooey,
        .liquid-gooey-demo .liquid-gooey-share .limo-liquid-gooey-content {
          max-inline-size: 100%;
          flex-wrap: wrap;
        }
        .liquid-gooey-demo .liquid-gooey-share .limo-liquid-gooey-content { gap: 6px; }
        .liquid-gooey-demo .liquid-gooey-share .limo-button {
          background: transparent;
          border-color: transparent;
          box-shadow: none;
          color: var(--limo-on-primary);
          padding-inline: var(--limo-space-3);
        }
        .liquid-gooey-demo .liquid-gooey-share[data-fallback="true"] .limo-button,
        .liquid-gooey-demo .limo-liquid-gooey[data-disabled="true"] .limo-button,
        .liquid-gooey-demo .limo-liquid-gooey[data-reduced-motion="true"] .limo-button {
          background: var(--limo-primary);
          color: var(--limo-on-primary);
        }
        .liquid-gooey-demo .liquid-gooey-action {
          overflow: hidden;
          max-inline-size: 0;
          opacity: 0;
          transform: translateX(-10px);
          transition:
            max-inline-size var(--limo-duration) var(--limo-ease),
            opacity var(--limo-fast) var(--limo-ease),
            transform var(--limo-duration) var(--limo-ease);
        }
        .liquid-gooey-demo .liquid-gooey-share[data-open="true"] .liquid-gooey-action {
          max-inline-size: 12rem;
          opacity: 1;
          transform: none;
        }
        .liquid-gooey-demo .liquid-gooey-views {
          display: inline-flex;
          max-inline-size: 100%;
          overflow-x: auto;
          padding: var(--limo-space-1);
          border: 1px solid var(--limo-border);
          border-radius: var(--limo-radius-lg);
          background: var(--limo-subtle);
        }
        .liquid-gooey-demo .liquid-gooey-views .limo-liquid-gooey-content { gap: 2px; }
        .liquid-gooey-demo .liquid-gooey-views button {
          position: relative;
          min-block-size: var(--limo-control-md);
          padding: 0 var(--limo-space-3);
          border: 0;
          border-radius: var(--limo-radius-md);
          background: transparent;
          color: var(--limo-fg);
          font: 500 13px/1 var(--limo-font);
          white-space: nowrap;
          cursor: pointer;
        }
        .liquid-gooey-demo .liquid-gooey-views button[aria-pressed="true"] { color: var(--limo-on-primary); }
        .liquid-gooey-demo .liquid-gooey-views button:focus-visible {
          outline: 2px solid var(--limo-ring);
          outline-offset: 2px;
        }
        .liquid-gooey-demo .liquid-gooey-controls { display: flex; flex-wrap: wrap; gap: var(--limo-space-2); align-items: center; }
        @media (prefers-reduced-motion: reduce) {
          .liquid-gooey-demo .liquid-gooey-action { transition: none; }
          .liquid-gooey-demo .liquid-gooey-share .limo-button {
            background: var(--limo-primary);
            color: var(--limo-on-primary);
          }
        }
      `}</style>

      <section>
        <h3>{t.morphTitle}</h3>
        <p>{t.morphHint}</p>
        <div
          className="liquid-gooey-share"
          data-open={open}
          style={{ marginBlockStart: "var(--limo-space-3)" }}
        >
          <LiquidGooey mode="morph" intensity={intensity} paused={paused} disabled={disabled}>
            <LiquidGooeyItem>
              <Button
                aria-expanded={open}
                onClick={() => {
                  setOpen((value) => !value)
                  setStatus("")
                }}
              >
                <Share2 size={16} aria-hidden="true" />
                {t.share}
              </Button>
            </LiquidGooeyItem>
            <LiquidGooeyItem className="liquid-gooey-action" inert={!open ? true : undefined}>
              <Button variant="secondary" disabled={!open} onClick={() => setStatus(t.copied)}>
                <Copy size={16} aria-hidden="true" />
                {t.copy}
              </Button>
            </LiquidGooeyItem>
            <LiquidGooeyItem className="liquid-gooey-action" inert={!open ? true : undefined}>
              <Button variant="secondary" disabled={!open} onClick={() => setStatus(t.invited)}>
                <UserPlus size={16} aria-hidden="true" />
                {t.invite}
              </Button>
            </LiquidGooeyItem>
            <LiquidGooeyItem className="liquid-gooey-action" inert={!open ? true : undefined}>
              <Button variant="secondary" disabled={!open} onClick={() => setStatus(t.mailed)}>
                <Mail size={16} aria-hidden="true" />
                {t.email}
              </Button>
            </LiquidGooeyItem>
          </LiquidGooey>
        </div>
        <output>{status}</output>
      </section>

      <section>
        <h3>{t.moveTitle}</h3>
        <p>{t.moveHint}</p>
        <div
          className="liquid-gooey-views"
          role="toolbar"
          aria-label={t.moveTitle}
          onKeyDown={onViewKey}
          style={{ marginBlockStart: "var(--limo-space-3)" }}
        >
          <LiquidGooey mode="move" intensity={intensity} paused={paused} disabled={disabled}>
            {views.map((id, index) => (
              <LiquidGooeyItem key={id} active={view === id}>
                <button
                  type="button"
                  aria-pressed={view === id}
                  ref={(node) => {
                    viewButtons.current[index] = node
                  }}
                  onClick={() => selectView(id)}
                >
                  {t[id]}
                </button>
              </LiquidGooeyItem>
            ))}
          </LiquidGooey>
        </div>
      </section>

      <div className="liquid-gooey-controls">
        <label>
          {t.intensity}{" "}
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={intensity}
            onChange={(event) => setIntensity(event.currentTarget.valueAsNumber)}
          />
        </label>
        <Button
          size="sm"
          variant="secondary"
          aria-pressed={paused}
          onClick={() => setPaused((value) => !value)}
        >
          {t.pause}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          aria-pressed={disabled}
          onClick={() => setDisabled((value) => !value)}
        >
          {t.disable}
        </Button>
      </div>
    </div>
  )
}
