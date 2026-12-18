export interface SankeyNode {
  id: string
  label: string
  /** Zero-based layer. Links must advance to a later layer. */
  layer: number
}

export interface SankeyLink {
  id: string
  source: string
  target: string
  /** Positive and finite. */
  value: number
}

export interface DrawnNode extends SankeyNode {
  x: number
  y: number
  height: number
  colorIndex: number
}

export interface DrawnLink extends SankeyLink {
  sourceNode: DrawnNode
  targetNode: DrawnNode
  path: string
}

export interface SankeyLayout {
  width: number
  height: number
  nodeWidth: number
  nodes: ReadonlyMap<string, DrawnNode>
  links: ReadonlyMap<string, DrawnLink>
  incoming: ReadonlyMap<string, readonly SankeyLink[]>
  outgoing: ReadonlyMap<string, readonly SankeyLink[]>
}

export type SankeySelection = { type: "node" | "link"; id: string }

const minWidth = 560
const nodeWidth = 12
const margin = 12
const gap = 12

function append<K, T>(groups: Map<K, T[]>, key: K, value: T) {
  const group = groups.get(key)
  if (group) group.push(value)
  else groups.set(key, [value])
}

function validNodes(nodes: readonly SankeyNode[]) {
  const byId = new Map<string, SankeyNode>()
  for (const node of nodes) {
    if (!node.id || !node.label || !Number.isSafeInteger(node.layer) || node.layer < 0) continue
    if (!byId.has(node.id)) byId.set(node.id, node)
  }
  return byId
}

function validLinks(links: readonly SankeyLink[], nodes: ReadonlyMap<string, SankeyNode>) {
  const byId = new Map<string, SankeyLink>()
  for (const link of links) {
    if (!link.id || byId.has(link.id) || !Number.isFinite(link.value) || link.value <= 0) continue
    const source = nodes.get(link.source)
    const target = nodes.get(link.target)
    if (source && target && source.layer < target.layer) byId.set(link.id, link)
  }
  return [...byId.values()]
}

function getWeights(nodes: Iterable<SankeyNode>, links: readonly SankeyLink[]) {
  const incoming = new Map<string, SankeyLink[]>()
  const outgoing = new Map<string, SankeyLink[]>()
  // Normalize before summing so finite values can never overflow the geometry.
  const max = links.reduce((largest, link) => Math.max(largest, link.value), 0)
  const weight = (link: SankeyLink) => link.value / max
  for (const link of links) {
    append(incoming, link.target, link)
    append(outgoing, link.source, link)
  }

  const inputWeight = new Map<string, number>()
  const outputWeight = new Map<string, number>()
  const layers = new Map<number, SankeyNode[]>()
  for (const node of nodes) {
    if (!incoming.has(node.id) && !outgoing.has(node.id)) continue
    append(layers, node.layer, node)
    inputWeight.set(
      node.id,
      (incoming.get(node.id) ?? []).reduce((sum, link) => sum + weight(link), 0),
    )
    outputWeight.set(
      node.id,
      (outgoing.get(node.id) ?? []).reduce((sum, link) => sum + weight(link), 0),
    )
  }
  return { incoming, outgoing, layers, inputWeight, outputWeight, weight }
}

function placeNodes(
  layers: ReadonlyMap<number, readonly SankeyNode[]>,
  nodeWeight: (node: SankeyNode) => number,
) {
  const columns = [...layers].sort(([a], [b]) => a - b).map(([, column]) => column)
  const intervals = Math.max(0, columns.length - 1)
  const width = Math.max(minWidth, 2 * margin + nodeWidth + intervals * (nodeWidth + gap))
  const columnStep = (width - 2 * margin - nodeWidth) / Math.max(1, intervals)
  const tallest = columns.reduce((max, column) => Math.max(max, column.length), 0)
  const height = Math.max(184, 2 * margin + tallest * (gap + 10))
  const available = height - 2 * margin
  const sizes = columns.map((column) => ({
    gapTotal: gap * (column.length - 1),
    sum: column.reduce((total, node) => total + nodeWeight(node), 0),
  }))
  const scale = sizes.reduce(
    (minimum, { gapTotal, sum }) => Math.min(minimum, (available - gapTotal) / sum),
    Infinity,
  )
  const nodes = new Map<string, DrawnNode>()

  for (const [index, column] of columns.entries()) {
    const x = margin + index * columnStep
    const { gapTotal, sum } = sizes[index]
    let y = (height - (sum * scale + gapTotal)) / 2
    for (const node of column) {
      const nodeHeight = nodeWeight(node) * scale
      nodes.set(node.id, { ...node, x, y, height: nodeHeight, colorIndex: nodes.size })
      y += nodeHeight + gap
    }
  }
  return { nodes, width, height, scale }
}

function edgeOffsets(
  nodes: ReadonlyMap<string, DrawnNode>,
  groups: ReadonlyMap<string, readonly SankeyLink[]>,
  totals: ReadonlyMap<string, number>,
  getAdjacent: (link: SankeyLink) => string,
  thickness: (link: SankeyLink) => number,
  scale: number,
) {
  const positions = new Map<string, number>()
  for (const [id, links] of groups) {
    const node = nodes.get(id)!
    let y = node.y + (node.height - totals.get(id)! * scale) / 2
    const ordered = [...links].sort((a, b) => nodes.get(getAdjacent(a))!.y - nodes.get(getAdjacent(b))!.y)
    for (const link of ordered) {
      positions.set(link.id, y)
      y += thickness(link)
    }
  }
  return positions
}

function ribbon(x: number, y: number, tx: number, ty: number, weight: number) {
  const mid = (x + tx) / 2
  return [
    "M",
    x,
    y,
    "C",
    mid,
    y,
    mid,
    ty,
    tx,
    ty,
    "L",
    tx,
    ty + weight,
    "C",
    mid,
    ty + weight,
    mid,
    y + weight,
    x,
    y + weight,
    "Z",
  ].join(" ")
}

export function layoutSankey(
  inputNodes: readonly SankeyNode[],
  inputLinks: readonly SankeyLink[],
): SankeyLayout {
  const byId = validNodes(inputNodes)
  const links = validLinks(inputLinks, byId)
  const { incoming, outgoing, layers, inputWeight, outputWeight, weight } = getWeights(byId.values(), links)
  const nodeWeight = ({ id }: SankeyNode) => Math.max(inputWeight.get(id)!, outputWeight.get(id)!)
  const { nodes, width, height, scale } = placeNodes(layers, nodeWeight)
  const thickness = (link: SankeyLink) => weight(link) * scale
  const starts = edgeOffsets(nodes, outgoing, outputWeight, (link) => link.target, thickness, scale)
  const ends = edgeOffsets(nodes, incoming, inputWeight, (link) => link.source, thickness, scale)
  const drawn = new Map<string, DrawnLink>()
  for (const link of links) {
    const sourceNode = nodes.get(link.source)!
    const targetNode = nodes.get(link.target)!
    const path = ribbon(
      sourceNode.x + nodeWidth,
      starts.get(link.id)!,
      targetNode.x,
      ends.get(link.id)!,
      thickness(link),
    )
    drawn.set(link.id, { ...link, sourceNode, targetNode, path })
  }
  return { width, height, nodeWidth, nodes, links: drawn, incoming, outgoing }
}

function collectBranch(
  start: string,
  groups: ReadonlyMap<string, readonly SankeyLink[]>,
  next: (link: SankeyLink) => string,
  links: Set<string>,
  nodes: Set<string>,
) {
  const seen = new Set<string>()
  const pending = [start]
  while (pending.length) {
    const id = pending.pop()!
    if (seen.has(id)) continue
    seen.add(id)
    nodes.add(id)
    for (const link of groups.get(id) ?? []) {
      pending.push(next(link))
      links.add(link.id)
    }
  }
}

export function sankeyLineage(layout: SankeyLayout, selection?: SankeySelection) {
  if (!selection) return undefined
  const link = selection.type === "link" ? layout.links.get(selection.id) : undefined
  const nodes = new Set<string>()
  const links = new Set<string>()
  if (link) links.add(link.id)
  collectBranch(link?.source ?? selection.id, layout.incoming, (flow) => flow.source, links, nodes)
  collectBranch(link?.target ?? selection.id, layout.outgoing, (flow) => flow.target, links, nodes)
  return { links, nodes }
}
