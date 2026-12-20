import type { AgentHandoff, AgentNetworkAgent } from "./AgentNetwork.js"

export const networkCellWidth = 156
export const networkCellHeight = 96
const railSize = 28

interface Position {
  column: number
  stage: number
}

function stageAgents(agents: ReadonlyMap<string, AgentNetworkAgent>, handoffs: readonly AgentHandoff[]) {
  const stages = new Map<string, number>()
  const incoming = new Map<string, number>()
  const outgoing = new Map<string, string[]>()
  for (const { from, to } of handoffs) {
    if (from === to) continue
    incoming.set(to, (incoming.get(to) ?? 0) + 1)
    const children = outgoing.get(from) ?? []
    children.push(to)
    outgoing.set(from, children)
  }

  const pending = [...agents.keys()].filter((id) => !incoming.has(id))
  const placed = new Set<string>()
  let cursor = 0
  function advance() {
    while (cursor < pending.length) {
      const id = pending[cursor++]
      if (placed.has(id)) continue
      const stage = stages.get(id) ?? 0
      stages.set(id, stage)
      placed.add(id)
      for (const next of outgoing.get(id) ?? []) {
        if (placed.has(next)) continue
        stages.set(next, Math.max(stage + 1, stages.get(next) ?? 0))
        const remaining = (incoming.get(next) ?? 1) - 1
        incoming.set(next, remaining)
        if (remaining === 0) pending.push(next)
      }
    }
  }
  advance()
  for (const id of agents.keys()) {
    // A cycle may leave no root. Start its remaining agents in host order.
    if (!placed.has(id)) {
      pending.push(id)
      advance()
    }
  }
  return stages
}

export function layoutAgentNetwork(
  agents: readonly AgentNetworkAgent[],
  handoffs: readonly AgentHandoff[],
) {
  const byId = new Map<string, AgentNetworkAgent>()
  for (const agent of agents) {
    if (!byId.has(agent.id)) byId.set(agent.id, agent)
  }
  const seen = new Set<string>()
  const links = handoffs.filter(({ id, from, to }) => {
    if (seen.has(id) || !byId.has(from) || !byId.has(to)) return false
    seen.add(id)
    return true
  })
  const stages = stageAgents(byId, links)
  const widths = new Map<number, number>()
  const positions = new Map<string, Position>()
  let columns = 1
  let rows = 1
  for (const id of byId.keys()) {
    const stage = stages.get(id) ?? 0
    const column = widths.get(stage) ?? 0
    widths.set(stage, column + 1)
    columns = Math.max(columns, column + 1)
    rows = Math.max(rows, stage + 1)
    positions.set(id, { column, stage })
  }
  const nodes = [...byId.values()]
    .map((agent) => {
      const { column, stage } = positions.get(agent.id) ?? { column: 0, stage: 0 }
      return { agent, stage, gridColumn: columns - (widths.get(stage) ?? 1) + column * 2 + 1 }
    })
    .sort((a, b) => a.stage - b.stage || a.gridColumn - b.gridColumn)
  const needsRail = links.some(
    ({ from, to }) => Math.abs((stages.get(from) ?? 0) - (stages.get(to) ?? 0)) > 1,
  )
  const railWidth = needsRail ? railSize : 0
  const width = columns * networkCellWidth + railWidth * 2
  return { byId, links, columns, rows, nodes, railWidth, width }
}

type NetworkLayout = ReturnType<typeof layoutAgentNetwork>
type RenderNode = NetworkLayout["nodes"][number]

interface NetworkSize {
  width: number
  height: number
}

export function networkConnector(
  from: RenderNode,
  to: RenderNode,
  layout: NetworkLayout,
  size: NetworkSize,
) {
  // Scale grid positions, leaving the SVG's strokes, markers and turns in CSS pixels.
  const sx = size.width / layout.width
  const sy = size.height / (layout.rows * networkCellHeight)
  const x1 = (layout.railWidth + (from.gridColumn * networkCellWidth) / 2) * sx
  const x2 = (layout.railWidth + (to.gridColumn * networkCellWidth) / 2) * sx
  const start = (from.stage + 0.5) * networkCellHeight * sy
  const end = (to.stage + 0.5) * networkCellHeight * sy
  // 3.75rem card in a 6rem row, plus a small gap for the arrow tip.
  const edge = 32 * sy
  if (from === to) {
    const x = x1 + 42 * sx
    const outer = x1 + 83 * sx
    return `M ${x} ${start + edge} C ${outer} ${start + 42 * sy}, ${outer} ${start - 42 * sy}, ${x} ${start - edge}`
  }
  if (start === end) {
    // Opposite directions use opposite row gutters.
    const direction = x1 < x2 ? 1 : -1
    const source = x1 + direction * 12 * sx
    const target = x2 - direction * 12 * sx
    const anchor = start + direction * edge
    const gutter = start + direction * 44 * sy
    return `M ${source} ${anchor} C ${source} ${gutter}, ${target} ${gutter}, ${target} ${anchor}`
  }
  const backwards = start > end
  const direction = backwards ? -1 : 1
  const y1 = start + direction * edge
  const y2 = end - direction * edge
  if (Math.abs(from.stage - to.stage) > 1) {
    const inset = (layout.railWidth * sx) / 2
    const rail = backwards ? inset : size.width - inset
    const source = x1 + direction * 42 * sx
    const target = x2 + direction * 42 * sx
    // Fit two quarter turns between each anchor and the rail, centered on the row gutter.
    const r = Math.min(16 * sy, Math.abs(rail - source) / 2, Math.abs(rail - target) / 2)
    const d = direction * r
    return [
      `M ${source} ${y1} a ${r} ${r} 0 0 0 ${d} ${d}`,
      `H ${rail - d} a ${r} ${r} 0 0 1 ${d} ${d}`,
      `L ${rail} ${y2 - 2 * d} a ${r} ${r} 0 0 1 ${-d} ${d}`,
      `H ${target + d} A ${r} ${r} 0 0 0 ${target} ${y2}`,
    ].join(" ")
  }
  const middle = (y1 + y2) / 2
  // Offset returns so a pair of opposite handoffs remains distinguishable.
  if (backwards) {
    return `M ${x1 + 24 * sx} ${y1} C ${x1 + 38 * sx} ${middle}, ${x2 + 38 * sx} ${middle}, ${x2 + 24 * sx} ${y2}`
  }
  return `M ${x1} ${y1} C ${x1} ${middle}, ${x2} ${middle}, ${x2} ${y2}`
}
