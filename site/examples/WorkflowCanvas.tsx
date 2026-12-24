import { useState } from "react"
import { useLimoLocale, type LimoLocale, WorkflowCanvas, type WorkflowEdge } from "@limo-ui/react"

const en = {
  inputs: "Collect",
  review: "Review",
  ship: "Publish",
}
const copy = {
  en,
  "zh-CN": {
    inputs: "收集",
    review: "审查",
    ship: "发布",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
  const [nodes, setNodes] = useState([
    { id: "inputs", label: "Collect", x: 24, y: 25 },
    { id: "review", label: "Review", x: 76, y: 50 },
    { id: "ship", label: "Publish", x: 28, y: 76 },
  ])
  const [edges, setEdges] = useState<WorkflowEdge[]>([{ from: "inputs", to: "review" }])
  return (
    <WorkflowCanvas
      nodes={nodes.map((node) => ({ ...node, label: messages[node.id as keyof typeof en] }))}
      edges={edges}
      onNodeMove={(id, point) =>
        setNodes((current) => current.map((node) => (node.id === id ? { ...node, ...point } : node)))
      }
      onConnect={(from, to) => setEdges((current) => [...current, { from, to }])}
    />
  )
}
