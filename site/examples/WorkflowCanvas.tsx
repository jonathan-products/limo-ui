import { useState } from "react"
import { WorkflowCanvas, type WorkflowEdge } from "@limo-ui/react"

export default function Example() {
  const [nodes, setNodes] = useState([
    { id: "inputs", label: "Collect", x: 24, y: 25 },
    { id: "review", label: "Review", x: 76, y: 50 },
    { id: "ship", label: "Publish", x: 28, y: 76 },
  ])
  const [edges, setEdges] = useState<WorkflowEdge[]>([{ from: "inputs", to: "review" }])
  return (
    <WorkflowCanvas
      nodes={nodes}
      edges={edges}
      onNodeMove={(id, point) =>
        setNodes((current) => current.map((node) => (node.id === id ? { ...node, ...point } : node)))
      }
      onConnect={(from, to) => setEdges((current) => [...current, { from, to }])}
    />
  )
}
