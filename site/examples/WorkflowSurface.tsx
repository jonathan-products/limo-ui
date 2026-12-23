import { useState } from "react"
import { WorkflowSurface, type WorkflowEdge } from "@limo-ui/react"

export default function Example() {
  const [nodes, setNodes] = useState([
    { id: "draft", label: "Draft", x: 24, y: 24, input: false },
    { id: "publish", label: "Publish", x: 24, y: 132, output: false },
  ])
  const [edges, setEdges] = useState<WorkflowEdge[]>([])
  const [selected, select] = useState("draft")
  const [source, start] = useState<string>()
  return (
    <div className="limo-editor-stack">
      <div style={{ height: 220, overflow: "auto", borderRadius: 12, background: "var(--limo-subtle)" }}>
        <WorkflowSurface
          orientation="vertical"
          nodes={nodes}
          edges={edges}
          selectedId={selected}
          onSelect={select}
          onNodeMove={(id, point) =>
            setNodes((current) => current.map((node) => (node.id === id ? { ...node, ...point } : node)))
          }
          sourceId={source}
          onSourceChange={start}
          onConnect={(from, to) => {
            if (from === to) return
            setEdges([{ from, to }])
            select(to)
            start(undefined)
          }}
        />
      </div>
      <span role="status">
        {source
          ? "Choose Publish or press Escape."
          : edges.length
            ? "Draft → Publish"
            : "Connect Draft to Publish using its arrow."}
      </span>
    </div>
  )
}
