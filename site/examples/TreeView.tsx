import { BookOpen, Circle, Layers3 } from "lucide-react"
import { TreeView, type TreeViewItem } from "@limo-ui/react"

const outline = [
  {
    id: "design",
    label: "Design",
    icon: <Layers3 size={16} />,
    children: [
      { id: "principles", label: "Design principles", icon: <Circle size={12} /> },
      { id: "tokens", label: "Visual tokens", icon: <Circle size={12} /> },
    ],
  },
  {
    id: "components",
    label: "Components",
    icon: <BookOpen size={16} />,
    children: [
      {
        id: "foundations",
        label: "Foundations",
        children: [
          { id: "inputs", label: "Inputs", icon: <Circle size={12} /> },
          { id: "navigation", label: "Navigation", icon: <Circle size={12} /> },
        ],
      },
      { id: "patterns", label: "Product patterns", icon: <Circle size={12} /> },
    ],
  },
  { id: "releases", label: "Releases", icon: <BookOpen size={16} /> },
] as const satisfies readonly TreeViewItem[]

export default function Example() {
  return (
    <TreeView
      label="Library outline"
      items={outline}
      defaultExpandedIds={["design"]}
      defaultSelectedId="principles"
    />
  )
}
