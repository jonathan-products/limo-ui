import { TreeSelect, type TreeViewItem } from "@limo-ui/react"

const folders = [
  {
    id: "design",
    label: "Design",
    children: [
      { id: "patterns", label: "Interaction patterns" },
      {
        id: "research",
        label: "Research",
        children: [{ id: "interviews", label: "Customer interview summaries and observations" }],
      },
    ],
  },
  {
    id: "engineering",
    label: "Engineering",
    children: [
      { id: "reports", label: "Build reports" },
      { id: "release", label: "Release notes" },
    ],
  },
] as const satisfies readonly TreeViewItem[]

export default function Example() {
  return (
    <div style={{ width: "min(100%, 20rem)" }}>
      <TreeSelect label="Destination folder" items={folders} />
    </div>
  )
}
