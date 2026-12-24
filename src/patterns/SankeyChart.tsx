"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useId, useMemo, useState } from "react"
import type { CSSProperties, ReactNode } from "react"
import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { layoutSankey, sankeyLineage } from "./sankey-layout.js"
import type { DrawnLink, SankeyLayout, SankeyLink, SankeyNode, SankeySelection } from "./sankey-layout.js"

const en = {
  directions: (incoming: number, outgoing: number) => `${incoming} incoming · ${outgoing} outgoing`,
  inspect: "Select a node or flow to inspect it.",
  omitted: (count: number) => `${count} ${count === 1 ? "link" : "links"} omitted`,
  empty: "No flow data",
  nodes: "Nodes",
  values: "Flow values",
  flows: "Flows",
}
const messages = {
  en,
  "zh-CN": {
    directions: (incoming: number, outgoing: number) => `${incoming} 条流入 · ${outgoing} 条流出`,
    inspect: "选择一个节点或流向以查看详情。",
    omitted: (count: number) => `已省略 ${count} 条连接`,
    empty: "暂无流向数据",
    nodes: "节点",
    values: "流向数值",
    flows: "流向",
  },
} satisfies Record<LimoLocale, typeof en>

export type { SankeyLink, SankeyNode } from "./sankey-layout.js"

export interface SankeyChartProps {
  title: ReactNode
  /** A layered directed graph. Unconnected nodes and links with invalid values or layers are omitted. */
  nodes: readonly SankeyNode[]
  links: readonly SankeyLink[]
  formatValue?: (value: number) => string
  className?: string
}

const exactValues = {
  en: new Intl.NumberFormat("en", { maximumSignificantDigits: 21 }),
  "zh-CN": new Intl.NumberFormat("zh-CN", { maximumSignificantDigits: 21 }),
}

const shades = [
  "var(--limo-accent)",
  "var(--limo-success)",
  "var(--limo-warning)",
  "var(--limo-fg)",
  "var(--limo-muted)",
]

function ink(index: number): CSSProperties {
  return { "--limo-sankey-ink": shades[index % shades.length] } as CSSProperties
}

function sameSelection(a: SankeySelection | undefined, b: SankeySelection) {
  return a?.type === b.type && a.id === b.id
}

function caption(link: DrawnLink) {
  return link.sourceNode.label + " → " + link.targetNode.label
}

function exists(layout: SankeyLayout, selection?: SankeySelection) {
  if (!selection) return undefined
  const marks = selection.type === "node" ? layout.nodes : layout.links
  return marks.has(selection.id) ? selection : undefined
}

interface ChartInteractions {
  focus: (selection: SankeySelection | undefined) => void
  preview: (selection: SankeySelection | undefined) => void
  toggle: (selection: SankeySelection) => void
  selected?: SankeySelection
}

function FlowPlot({
  layout,
  active,
  preview,
  toggle,
}: ChartInteractions & { layout: SankeyLayout; active?: SankeySelection }) {
  const lineage = sankeyLineage(layout, active)
  return (
    <svg
      className="limo-sankey-plot"
      aria-hidden="true"
      viewBox={"0 0 " + layout.width + " " + layout.height}
    >
      {[...layout.links.values()].map((link) => {
        const item: SankeySelection = { type: "link", id: link.id }
        return (
          <path
            key={link.id}
            className="limo-sankey-ribbon"
            data-link-id={link.id}
            data-muted={lineage && !lineage.links.has(link.id) ? "" : undefined}
            data-highlighted={lineage?.links.has(link.id) ? "" : undefined}
            d={link.path}
            style={ink(link.sourceNode.colorIndex)}
            onPointerEnter={() => preview(item)}
            onPointerLeave={() => preview(undefined)}
            onClick={() => toggle(item)}
          />
        )
      })}
      {[...layout.nodes.values()].map((node) => {
        const item: SankeySelection = { type: "node", id: node.id }
        return (
          <rect
            key={node.id}
            className="limo-sankey-node"
            x={node.x}
            y={node.y}
            width={layout.nodeWidth}
            height={node.height}
            style={ink(node.colorIndex)}
            data-muted={lineage && !lineage.nodes.has(node.id) ? "" : undefined}
            onPointerEnter={() => preview(item)}
            onPointerLeave={() => preview(undefined)}
            onClick={() => toggle(item)}
          />
        )
      })}
    </svg>
  )
}

function MarkButton({
  item,
  children,
  colorIndex,
  focus,
  preview,
  toggle,
  selected,
}: ChartInteractions & {
  item: SankeySelection
  children: ReactNode
  colorIndex: number
}) {
  return (
    <button
      type="button"
      className="limo-sankey-mark"
      aria-pressed={sameSelection(selected, item)}
      onFocus={() => focus(item)}
      onBlur={() => focus(undefined)}
      onPointerEnter={() => preview(item)}
      onPointerLeave={() => preview(undefined)}
      onClick={() => toggle(item)}
    >
      <span aria-hidden="true" className="limo-sankey-key" style={ink(colorIndex)} />
      {children}
    </button>
  )
}

function FlowSummary({
  layout,
  selection,
  formatValue,
}: {
  layout: SankeyLayout
  selection?: SankeySelection
  formatValue: (value: number) => string
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const node = selection?.type === "node" && layout.nodes.get(selection.id)
  const link = selection?.type === "link" && layout.links.get(selection.id)
  const incoming = node ? (layout.incoming.get(node.id)?.length ?? 0) : 0
  const outgoing = node ? (layout.outgoing.get(node.id)?.length ?? 0) : 0

  return (
    <div role="status" className="limo-sankey-summary">
      {link && (
        <>
          <strong>{caption(link)}</strong>
          <span>{formatValue(link.value)}</span>
        </>
      )}
      {node && (
        <>
          <strong>{node.label}</strong>
          <span>{copy.directions(incoming, outgoing)}</span>
        </>
      )}
      {!selection && <span>{copy.inspect}</span>}
    </div>
  )
}

export function SankeyChart({
  title,
  nodes,
  links,
  formatValue: providedFormat,
  className,
}: SankeyChartProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const formatValue = providedFormat ?? ((value: number) => exactValues[locale].format(value))
  const id = useId()
  const layout = useMemo(() => layoutSankey(nodes, links), [nodes, links])
  const [selected, setSelected] = useState<SankeySelection>()
  const [highlight, setHighlight] = useState<SankeySelection>()
  const [focused, setFocused] = useState<SankeySelection>()
  const active = exists(layout, highlight) ?? exists(layout, focused) ?? exists(layout, selected)
  const omitted = links.length - layout.links.size

  const interactions: ChartInteractions = {
    preview: setHighlight,
    focus(item) {
      if (item) setHighlight(undefined)
      setFocused(item)
    },
    selected,
    toggle(item) {
      setSelected((prior) => (sameSelection(prior, item) ? undefined : item))
    },
  }
  return (
    <section
      className={clsx("limo-sankey", className)}
      aria-labelledby={id}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !active) return
        event.stopPropagation()
        setSelected(undefined)
        setHighlight(undefined)
        setFocused(undefined)
      }}
    >
      <AdaptiveHeight contentClassName="limo-sankey-layout">
        <header className="limo-sankey-header">
          <strong id={id}>{title}</strong>
          {omitted > 0 && <span>{copy.omitted(omitted)}</span>}
        </header>
        {layout.links.size === 0 ? (
          <p className="limo-sankey-summary">{copy.empty}</p>
        ) : (
          <>
            <FlowPlot {...interactions} layout={layout} active={active} />
            <ul className="limo-sankey-keys" role="list" aria-label={copy.nodes}>
              {[...layout.nodes.values()].map((node) => (
                <li key={node.id}>
                  <MarkButton
                    {...interactions}
                    item={{ type: "node", id: node.id }}
                    colorIndex={node.colorIndex}
                  >
                    {node.label}
                  </MarkButton>
                </li>
              ))}
            </ul>
            <FlowSummary layout={layout} selection={active} formatValue={formatValue} />
            <details className="limo-sankey-values">
              <summary>{copy.values}</summary>
              <ul role="list" aria-label={copy.flows}>
                {[...layout.links.values()].map((link) => (
                  <li key={link.id}>
                    <MarkButton
                      {...interactions}
                      item={{ type: "link", id: link.id }}
                      colorIndex={link.sourceNode.colorIndex}
                    >
                      <span>{caption(link)}</span> <strong>{formatValue(link.value)}</strong>
                    </MarkButton>
                  </li>
                ))}
              </ul>
            </details>
          </>
        )}
      </AdaptiveHeight>
    </section>
  )
}
