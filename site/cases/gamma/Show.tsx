import { useEffect, useRef, useState, type ReactNode } from "react"
import { Button, Dialog } from "@limo-ui/react"
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Play } from "lucide-react"
import "./show.css"

const en = {
  present: "Present",
  title: "Presentation",
  previous: "Previous slide",
  next: "Next slide",
  close: "End presentation",
  enter: "Enter fullscreen",
  exit: "Exit fullscreen",
  denied: "Fullscreen unavailable. Continuing in windowed mode.",
  blocked: "Could not exit fullscreen. Press Esc to leave.",
  navigate: "Use the arrow keys to navigate",
  position: (n: number, count: number) => `Slide ${n} of ${count}`,
}
const copy = {
  en,
  "zh-CN": {
    present: "演示",
    title: "演示模式",
    previous: "上一张",
    next: "下一张",
    close: "结束演示",
    enter: "进入全屏",
    exit: "退出全屏",
    denied: "无法进入全屏，已继续使用窗口模式。",
    blocked: "无法退出全屏，请按 Esc 键退出。",
    navigate: "使用方向键翻页",
    position: (n, count) => `第 ${n} 张，共 ${count} 张`,
  },
} satisfies Record<"en" | "zh-CN", typeof en>

type ShowProps = {
  count: number
  index: number
  onIndex: (index: number) => void
  render: (index: number) => ReactNode
  locale: keyof typeof copy
}

function useScreen() {
  const dialog = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [full, setFull] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<"denied" | "blocked">()
  const generation = useRef(0)
  useEffect(() => {
    if (!open) return
    const sync = () => {
      setFull(document.fullscreenElement === dialog.current)
      setFailure(undefined)
    }
    document.addEventListener("fullscreenchange", sync)
    return () => document.removeEventListener("fullscreenchange", sync)
  }, [open])
  async function toggle() {
    const node = dialog.current
    if (!node || busy) return
    const id = generation.current
    const exiting = document.fullscreenElement === node
    setBusy(true)
    try {
      if (exiting) await document.exitFullscreen()
      else await node.requestFullscreen()
      if (id === generation.current) setFull(document.fullscreenElement === node)
    } catch {
      if (id === generation.current) setFailure(exiting ? "blocked" : "denied")
    } finally {
      if (id === generation.current) setBusy(false)
    }
  }
  function change(next: boolean) {
    if (!next && document.fullscreenElement === dialog.current && dialog.current) void toggle()
    generation.current++
    setOpen(next)
    setBusy(false)
    setFull(false)
    setFailure(undefined)
  }
  return { dialog, open, change, full, busy, toggle, failure }
}

function useNavigation(open: boolean, { count, index, onIndex }: ShowProps) {
  const stage = useRef<HTMLDivElement>(null)
  const go = (to: number) => {
    if (to !== index && to >= 0 && to < count) onIndex(to)
  }
  useEffect(() => {
    if (!open) return
    const navigate = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing)
        return
      const key = event.key
      if (key === " " && event.target !== stage.current) return
      const positions: Record<string, number> = {
        ArrowRight: index + 1,
        ArrowLeft: index - 1,
        " ": index + 1,
        Home: 0,
        End: count - 1,
      }
      if (!Object.hasOwn(positions, key)) return
      event.preventDefault()
      go(positions[key])
    }
    document.addEventListener("keydown", navigate, true)
    return () => document.removeEventListener("keydown", navigate, true)
  }, [open, count, index, onIndex])
  return { stage, go }
}

export function Show(props: ShowProps) {
  const { count, index, render, locale } = props
  const text = copy[locale]
  const screen = useScreen()
  const { stage, go } = useNavigation(screen.open, props)
  const label = screen.full ? text.exit : text.enter
  const Icon = screen.full ? Minimize2 : Maximize2
  return (
    <Dialog
      className="pr-show"
      ref={screen.dialog}
      open={screen.open}
      onOpenChange={screen.change}
      initialFocus={stage}
      title={text.title}
      closeLabel={text.close}
      trigger={
        <Button className="pr-show-trigger" disabled={!count} aria-label={text.present}>
          <Play size={15} fill="currentColor" aria-hidden />
          <span>{text.present}</span>
        </Button>
      }
    >
      <div
        className="pr-show-stage"
        ref={stage}
        role="region"
        tabIndex={0}
        aria-label={text.position(index + 1, count)}
        aria-keyshortcuts="ArrowLeft ArrowRight Home End Space"
      >
        <div className="pr-show-slide" key={index}>
          {count > 0 && render(index)}
        </div>
      </div>
      {screen.failure && <span role="alert">{text[screen.failure]}</span>}
      <div className="pr-show-controls">
        <span className="pr-show-hint">{text.navigate}</span>
        <div className="pr-show-navigation">
          <button
            type="button"
            aria-label={text.previous}
            aria-disabled={index <= 0}
            onClick={() => go(index - 1)}
          >
            <ChevronLeft size={20} aria-hidden />
          </button>
          <span role="status" aria-atomic="true">
            <span aria-hidden>
              {index + 1} <span className="pr-show-total">/ {count}</span>
            </span>
            <span className="limo-visually-hidden">{text.position(index + 1, count)}</span>
          </span>
          <button
            type="button"
            aria-label={text.next}
            aria-disabled={index >= count - 1}
            onClick={() => go(index + 1)}
          >
            <ChevronRight size={20} aria-hidden />
          </button>
        </div>
        <button
          type="button"
          aria-label={label}
          title={label}
          aria-busy={screen.busy}
          onClick={screen.toggle}
        >
          <Icon size={17} aria-hidden />
          <span>{label}</span>
        </button>
      </div>
    </Dialog>
  )
}
