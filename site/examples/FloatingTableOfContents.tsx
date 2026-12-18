import { useId, useRef } from "react"
import { FloatingTableOfContents, Heading, Text } from "@limo-ui/react"

const sections = [
  ["Overview", "The resource library brings files and reference notes together in one place."],
  ["Access", "Invite each teammate using the role that matches their responsibilities."],
  ["History", "Find changes to workspace access in the activity log."],
]

export default function Example() {
  const prefix = useId()
  const root = useRef<HTMLDivElement>(null)
  const items = sections.map(([label], index) => ({ id: `${prefix}-${index}`, label }))
  return (
    <div
      ref={root}
      tabIndex={0}
      role="region"
      aria-label="Sample article"
      style={{ maxHeight: "10rem", overflow: "auto", scrollbarGutter: "stable" }}
    >
      <FloatingTableOfContents scrollRoot={root} items={items} />
      {sections.map(([label, description], index) => (
        <section key={label} style={{ minHeight: "8rem" }}>
          <Heading
            id={items[index].id}
            level={3}
            size="sm"
            tabIndex={-1}
            style={{ scrollMarginTop: "3rem" }}
          >
            {label}
          </Heading>
          <Text size="sm">{description}</Text>
        </section>
      ))}
    </div>
  )
}
