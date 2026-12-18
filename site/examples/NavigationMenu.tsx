import { NavigationMenu } from "@limo-ui/react"

export default function Example() {
  return (
    <NavigationMenu
      label="Library sections"
      items={[
        { id: "playground", label: "Playground", href: "#/" },
        {
          id: "library",
          label: "Library",
          links: [
            { label: "Components", href: "#/components" },
            { label: "Documentation", href: "#/docs" },
          ],
        },
      ]}
    />
  )
}
