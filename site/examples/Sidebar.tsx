import { Sidebar } from "@limo-ui/react"

export default function Example() {
  return (
    <Sidebar
      label="Library shortcuts"
      sections={[
        {
          title: "Library",
          links: [{ id: "components", label: "Components", href: "#/components", current: true }],
        },
        {
          title: "Resources",
          links: [
            { id: "docs", label: "Documentation", href: "#/docs" },
            { id: "roadmap", label: "Roadmap", href: "#/roadmap" },
          ],
        },
      ]}
    />
  )
}
