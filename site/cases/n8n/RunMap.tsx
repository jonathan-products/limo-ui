import { useRef, useState, useLayoutEffect } from "react"
import { Button, WorkflowSurface } from "@limo-ui/react"
import {
  Webhook,
  Clock,
  Signpost,
  Braces,
  ShieldCheck,
  Truck,
  Zap,
  Minus,
  Plus,
  Scan,
  ChevronDown,
} from "lucide-react"
import { steps, result, duration, type Run, type Step } from "./engine"
import { StatusIcon } from "./History"
import { seconds, type Copy } from "./copy"

const edges = steps.slice(1).map((to, i) => ({ from: steps[Math.min(3, i)], to }))
const icons = {
  webhook: Webhook,
  schedule: Clock,
  normalize: Braces,
  validate: ShieldCheck,
  route: Signpost,
  standard: Truck,
  priority: Zap,
}
type Props = { t: Copy; run: Run; selected: Step; select: (step: Step) => void }
function node(run: Run, step: Step, t: Copy, small: boolean) {
  const Icon = icons[step === "trigger" ? run.trigger : step]
  const { status, rows } = result(run, step)
  const label = step === "trigger" ? t[run.trigger] : t[step]
  const ran = status === "success" || status === "failed"
  return {
    id: step,
    label,
    input: step !== "trigger",
    description: t[status] + (small && ran ? " · " + seconds(duration(run, step)) : ""),
    className: "sw-node sw-" + status,
    content: (
      <>
        <Icon size={28} aria-hidden className={"sw-symbol sw-" + step} />
        <i>
          <StatusIcon status={status} />
        </i>
        <span className="sw-caption">
          <strong>{small ? t.narrow[step === "trigger" ? run.trigger : step] : label}</strong>
          <small>
            {ran ? t.count(rows.length) + (small ? "" : " · " + seconds(duration(run, step))) : t[status]}
          </small>
        </span>
      </>
    ),
  }
}

export function RunMap({ t, run, selected, select }: Props) {
  const [zoom, scale] = useState(1)
  const [width, resize] = useState(900)
  const [closed, toggle] = useState(false)
  const view = useRef<HTMLDivElement>(null)
  const small = width < 761
  const size = small ? (width < 370 ? 38 : 44) : 60
  const margin = small ? 18 : 66
  const gap = Math.min((Math.max(310, width) - 2 * margin - size) / 4, small ? 118 : 196)
  const start = Math.max(margin, (width - gap * 4 - size) / 2)
  const nodes = steps.map((step, i) => ({
    ...node(run, step, t, small),
    x: start + Math.min(4, i) * gap,
    y: small ? (i === 4 ? 18 : i === 5 ? 122 : 70) : i === 4 ? 20 : i === 5 ? 154 : 87,
  }))
  useLayoutEffect(() => {
    const root = view.current!
    const update = () => {
      if (root.clientWidth) resize(root.clientWidth)
    }
    update()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(update)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    const root = view.current!
    const active = root.querySelector<HTMLElement>("[data-active].limo-workflow-frame")!
    const left = active.offsetLeft * zoom
    const right = left + size * zoom
    if (left - 35 < root.scrollLeft || right + 35 > root.scrollLeft + width || zoom === 1)
      root.scrollLeft = (left + right - width) / 2
    root.scrollTop = Math.max(0, (active.offsetTop + size / 2 + 18) * zoom - root.clientHeight / 2)
  }, [selected, width, zoom, closed, size])
  return (
    <section className="sw-path" data-closed={closed}>
      <div className="sw-map" ref={view} hidden={closed} data-small={small} data-cursor={run.cursor}>
        <WorkflowSurface
          label={t.map}
          nodes={nodes}
          edges={edges}
          nodeSize={{ width: size, height: size }}
          selectedId={selected}
          onSelect={(id) => select(id as Step)}
          style={{ zoom, width: start * 2 + 4 * gap + size, height: small ? 211 : 268 }}
        />
      </div>
      <div className="sw-tools">
        <Button
          size="sm"
          variant="ghost"
          aria-label={t.toggle}
          aria-expanded={!closed}
          onClick={() => toggle(!closed)}
        >
          <ChevronDown size={16} />
        </Button>
        {!closed && (
          <>
            <Button
              variant="ghost"
              size="sm"
              disabled={zoom <= 0.75}
              aria-label={t.zoomOut}
              onClick={() => scale(zoom - 0.25)}
            >
              <Minus size={15} />
            </Button>
            <span>{Math.round(zoom * 100)}%</span>
            <Button
              variant="ghost"
              size="sm"
              disabled={zoom >= 1.5}
              aria-label={t.zoomIn}
              onClick={() => scale(zoom + 0.25)}
            >
              <Plus size={15} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              aria-label={t.fit}
              title={t.fit}
              onClick={() => {
                scale(1)
                view.current!.scrollLeft = 0
                view.current!.scrollTop = 0
              }}
            >
              <Scan size={15} />
            </Button>
          </>
        )}
      </div>
    </section>
  )
}
