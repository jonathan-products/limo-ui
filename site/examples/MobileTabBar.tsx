import { BookOpen, Layers3, Map } from "lucide-react"
import { MobileTabBar } from "@limo-ui/react"

export default function Example() {
  return (
    <MobileTabBar
      label="Library sections"
      items={[
        {
          id: "components",
          label: "Components",
          href: "#/components",
          icon: <Layers3 size={18} />,
          current: true,
        },
        { id: "docs", label: "Docs", href: "#/docs", icon: <BookOpen size={18} /> },
        { id: "roadmap", label: "Roadmap", href: "#/roadmap", icon: <Map size={18} /> },
      ]}
    />
  )
}
