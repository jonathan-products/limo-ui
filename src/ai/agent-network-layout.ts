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

export function networkConnector(from: RenderNode, to: RenderNode, { railWidth, width }: NetworkLayout) {
  const x1 = railWidth + (from.gridColumn * networkCellWidth) / 2
  const x2 = railWidth + (to.gridColumn * networkCellWidth) / 2
  const start = from.stage * networkCellHeight + networkCellHeight / 2
  const end = to.stage * networkCellHeight + networkCellHeight / 2
  if (from === to) {
    return `M ${x1 + 42} ${start + 28} C ${x1 + 83} ${start + 42}, ${x1 + 83} ${start - 42}, ${x1 + 42} ${start - 28}`
  }
  if (start === end) {
    // Opposite directions use opposite row gutters. Vertical anchors stay outside fluid-width cards.
    const direction = x1 < x2 ? 1 : -1
    const source = x1 + direction * 12
    const target = x2 - direction * 12
    const anchor = start + direction * 31
    const gutter = start + direction * 44
    return `M ${source} ${anchor} C ${source} ${gutter}, ${target} ${gutter}, ${target} ${anchor}`
  }
  const backwards = start > end
  const y1 = start + (backwards ? -28 : 28)
  const y2 = end + (backwards ? 28 : -28)
  if (Math.abs(from.stage - to.stage) > 1) {
    // Use the gutters for skip-stage links, with returns on the opposite side.
    const direction = backwards ? -1 : 1
    const rail = backwards ? railWidth / 2 : width - railWidth / 2
    const source = x1 + direction * 42
    const target = x2 + direction * 42
    const leaveRow = y1 + direction * 12
    const enterRow = y2 - direction * 12
    return `M ${source} ${y1} C ${source} ${leaveRow}, ${rail} ${leaveRow}, ${rail} ${leaveRow + direction * 7} L ${rail} ${enterRow - direction * 7} C ${rail} ${enterRow}, ${target} ${enterRow}, ${target} ${y2}`
  }
  const middle = (y1 + y2) / 2
  // Offset returns so a pair of opposite handoffs remains distinguishable.
  if (backwards) {
    return `M ${x1 + 24} ${y1} C ${x1 + 38} ${middle}, ${x2 + 38} ${middle}, ${x2 + 24} ${y2}`
  }
  return `M ${x1} ${y1} C ${x1} ${middle}, ${x2} ${middle}, ${x2} ${y2}`
}
