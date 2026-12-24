"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"

import { clsx } from "clsx"
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react"
import {
  layoutAgentNetwork,
  networkCellHeight,
  networkCellWidth,
  networkConnector,
} from "./agent-network-layout.js"

const en = {
  idle: "Idle",
  running: "Running",
  waiting: "Waiting",
  complete: "Complete",
  error: "Error",
  details: "Agent details",
  incoming: "Incoming handoffs",
  outgoing: "Outgoing handoffs",
  internal: "Internal handoffs",
  from: "From ",
  to: "To ",
  within: "Within ",
  emptyHandoff: "No handoffs recorded",
  title: "Agent network",
  agents: "Agents",
  empty: "No agents",
}
const messages = {
  en,
  "zh-CN": {
    idle: "空闲",
    running: "运行中",
    waiting: "等待中",
    complete: "已完成",
    error: "错误",
    details: "智能体详情",
    incoming: "传入交接",
    outgoing: "传出交接",
    internal: "内部交接",
    from: "来自 ",
    to: "发送至 ",
    within: "内部：",
    emptyHandoff: "暂无交接记录",
    title: "智能体网络",
    agents: "智能体",
    empty: "暂无智能体",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export type AgentNetworkStatus = "idle" | "running" | "waiting" | "complete" | "error"

export interface AgentNetworkAgent {
  /** First occurrence wins when IDs are repeated. */
  id: string
  name: string
  status: AgentNetworkStatus
  details?: ReactNode
}

export interface AgentHandoff {
  id: string
  from: string
  to: string
  label: string
  at?: string
  details?: ReactNode
}

export interface AgentNetworkProps {
  title?: ReactNode
  agents: readonly AgentNetworkAgent[]
  handoffs?: readonly AgentHandoff[]
  activeAgentId?: string
  defaultActiveAgentId?: string
  onActiveAgentChange?: (id: string) => void
  className?: string
}

const emptyHandoffs: readonly AgentHandoff[] = []
type NetworkLayout = ReturnType<typeof layoutAgentNetwork>
type LayoutNode = NetworkLayout["nodes"][number]

function AgentStatus({ status }: { status: AgentNetworkStatus }) {
  const { locale } = useLimoLocale()
  return (
    <span className="limo-agent-network-status" data-status={status}>
      <span aria-hidden />
      {messages[locale][status]}
    </span>
  )
}

function AgentNode({
  node,
  active,
  detailsId,
  choose,
  restoreFocus,
}: {
  node: LayoutNode
  active: boolean
  detailsId: string
  choose: (id: string) => void
  restoreFocus: (removed: HTMLButtonElement) => void
}) {
  const { agent, stage, gridColumn } = node
  const button = useRef<HTMLButtonElement | null>(null)
  const attach = useCallback(
    (element: HTMLButtonElement | null) => {
      const previous = button.current
      if (!element && previous && previous.ownerDocument.activeElement === previous) restoreFocus(previous)
      button.current = element
    },
    [restoreFocus],
  )
  return (
    <li style={{ "--agent-grid-row": stage + 1, "--agent-grid-column": gridColumn } as CSSProperties}>
      <button
        ref={attach}
        type="button"
        aria-pressed={active}
        aria-controls={detailsId}
        onClick={() => choose(agent.id)}
      >
        <span className="limo-agent-network-name" title={agent.name}>
          {agent.name}
        </span>{" "}
        <AgentStatus status={agent.status} />
      </button>
    </li>
  )
}

function NetworkViewport({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const viewport = ref.current
    if (!viewport || typeof ResizeObserver === "undefined") return
    // A stacked list can become a scrollable grid without a new focus event.
    const observer = new ResizeObserver(() => {
      const focused = viewport.querySelector("button:focus")
      if (!focused || viewport.scrollWidth <= viewport.clientWidth) return
      const clip = viewport.getBoundingClientRect()
      const card = focused.getBoundingClientRect()
      const ring = 4 // 2px outline and 2px offset
      const left = Math.floor(card.left - clip.left - ring)
      const right = Math.ceil(card.right - clip.right + ring)
      if (left < 0) viewport.scrollLeft += left
      else if (right > 0) viewport.scrollLeft += right
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={ref} className="limo-agent-network-viewport">
      {children}
    </div>
  )
}

function Connections({ layout, active }: { layout: NetworkLayout; active: string }) {
  const id = useId()
  const svg = useRef<SVGSVGElement>(null)
  const [measured, setMeasured] = useState<{ width: number; height: number }>()
  useEffect(() => {
    const element = svg.current
    if (!element || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      if (width && height) setMeasured({ width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const size = measured ?? { width: layout.width, height: layout.rows * networkCellHeight }
  const byId = new Map(layout.nodes.map((node) => [node.agent.id, node]))
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="limo-agent-network-connections"
      ref={svg}
      // Anchor paths to the grid between measurements. At rest the viewBox matches CSS pixels.
      preserveAspectRatio="none"
      viewBox={`0 0 ${size.width} ${size.height}`}
    >
      <defs>
        {["base", "active"].map((tone) => (
          <marker
            key={tone}
            id={id + "-" + tone}
            viewBox="0 0 8 8"
            refX="7"
            refY="4"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
          >
            <polygon points="0,0 8,4 0,8 2,4" data-tone={tone} />
          </marker>
        ))}
      </defs>
      {layout.links.map(({ id: linkId, from, to }) => {
        const connected = from === active || to === active
        const source = byId.get(from)
        const target = byId.get(to)
        if (!source || !target) return null
        return (
          <path
            key={linkId}
            d={networkConnector(source, target, layout, size)}
            data-active={connected || undefined}
            markerEnd={`url(#${id}-${connected ? "active" : "base"})`}
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
    </svg>
  )
}

function HandoffList({
  heading,
  items,
  actor,
}: {
  heading: string
  items: readonly AgentHandoff[]
  actor: (item: AgentHandoff) => string
}) {
  if (!items.length) return null
  return (
    <div className="limo-agent-network-handoffs">
      <h3>{heading}</h3>
      <ul aria-label={heading} role="list">
        {items.map((item) => (
          <li key={item.id}>
            <div>
              <strong>{item.label}</strong>
              <span>{actor(item)}</span>
              {item.at && <span>{item.at}</span>}
            </div>
            {item.details && <div>{item.details}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}

function AgentDetails({
  agent,
  id,
  layout,
}: {
  agent: AgentNetworkAgent
  id: string
  layout: NetworkLayout
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const outgoing = layout.links.filter(({ from, to }) => from === agent.id && to !== agent.id)
  const incoming = layout.links.filter(({ from, to }) => to === agent.id && from !== agent.id)
  const internal = layout.links.filter(({ from, to }) => from === agent.id && to === agent.id)
  return (
    <section className="limo-agent-network-details" id={id} aria-label={copy.details}>
      <div className="limo-agent-network-details-heading">
        <strong>{agent.name}</strong>
        <AgentStatus status={agent.status} />
      </div>
      {agent.details && <div>{agent.details}</div>}
      <HandoffList
        heading={copy.incoming}
        items={incoming}
        actor={({ from }) => copy.from + layout.byId.get(from)?.name}
      />
      <HandoffList
        heading={copy.outgoing}
        items={outgoing}
        actor={({ to }) => copy.to + layout.byId.get(to)?.name}
      />
      <HandoffList heading={copy.internal} items={internal} actor={() => copy.within + agent.name} />
      {!incoming.length && !outgoing.length && !internal.length && <p>{copy.emptyHandoff}</p>}
    </section>
  )
}

export function AgentNetwork({
  title,
  agents,
  handoffs = emptyHandoffs,
  activeAgentId,
  defaultActiveAgentId,
  onActiveAgentChange,
  className,
}: AgentNetworkProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const id = useId()
  const detailsId = id + "-details"
  const titleRef = useRef<HTMLHeadingElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [localId, setLocalId] = useState(defaultActiveAgentId)
  const layout = useMemo(() => layoutAgentNetwork(agents, handoffs), [agents, handoffs])
  const selectedId = activeAgentId ?? localId
  const selected = selectedId === undefined ? undefined : layout.byId.get(selectedId)
  const active = selected ?? layout.nodes[0]?.agent
  const restoreFocus = useCallback((removed: HTMLButtonElement) => {
    queueMicrotask(() => {
      const { ownerDocument } = removed
      if (removed.isConnected || ownerDocument.activeElement !== ownerDocument.body) return
      const selected = listRef.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      const target = selected ?? titleRef.current
      target?.focus()
    })
  }, [])

  function choose(next: string) {
    if ((activeAgentId ?? active?.id) === next) return
    if (activeAgentId === undefined) setLocalId(next)
    onActiveAgentChange?.(next)
  }

  return (
    <section aria-labelledby={id} className={clsx("limo-agent-network", className)}>
      <h2 id={id} ref={titleRef} tabIndex={-1}>
        {title === undefined ? copy.title : title}
      </h2>
      <AdaptiveHeight contentClassName="limo-agent-network-content">
        {active ? (
          <>
            <NetworkViewport>
              <div
                className="limo-agent-network-map"
                style={
                  {
                    "--agent-columns": layout.columns,
                    "--agent-min-columns": layout.width / networkCellWidth,
                    "--agent-rail-ratio": layout.railWidth / layout.width,
                  } as CSSProperties
                }
              >
                <Connections layout={layout} active={active.id} />
                <ul ref={listRef} className="limo-agent-network-nodes" role="list" aria-label={copy.agents}>
                  {layout.nodes.map((node) => (
                    <AgentNode
                      key={node.agent.id}
                      node={node}
                      active={node.agent.id === active.id}
                      detailsId={detailsId}
                      choose={choose}
                      restoreFocus={restoreFocus}
                    />
                  ))}
                </ul>
              </div>
            </NetworkViewport>
            <AgentDetails key={active.id} agent={active} id={detailsId} layout={layout} />
          </>
        ) : (
          <p role="status">{copy.empty}</p>
        )}
      </AdaptiveHeight>
    </section>
  )
}
