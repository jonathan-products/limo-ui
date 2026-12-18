import { Breadcrumbs } from "@limo-ui/react"

export default function Example() {
  return (
    <Breadcrumbs
      items={[
        { label: "Limo UI", href: "#/" },
        { label: "Components", href: "#/components" },
        { label: "Breadcrumbs" },
      ]}
    />
  )
}
