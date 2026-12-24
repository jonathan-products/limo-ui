import { useState } from "react"
import { useLimoLocale, type LimoLocale, WorkflowSurface, type WorkflowEdge } from "@limo-ui/react"

const en = {
  draft: "Draft",
  publish: "Publish",
  choose: "Choose Publish or press Escape.",
  connected: "Draft → Publish",
  connect: "Connect Draft to Publish using its arrow.",
}
const copy = {
  en,
  "zh-CN": {
    draft: "草稿",
    publish: "发布",
    choose: "选择“发布”或按 Escape 取消。",
    connected: "草稿 → 发布",
    connect: "使用箭头连接“草稿”和“发布”。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export default function Example() {
  const { locale } = useLimoLocale()
  const messages = copy[locale]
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
          nodes={nodes.map((node) => ({
            ...node,
            label: node.id === "draft" ? messages.draft : messages.publish,
          }))}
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
        {source ? messages.choose : edges.length ? messages.connected : messages.connect}
      </span>
    </div>
  )
}
