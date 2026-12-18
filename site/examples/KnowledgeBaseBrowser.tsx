import { KnowledgeBaseBrowser, type KnowledgeDocument } from "@limo-ui/react"
import { useState } from "react"

const documents: KnowledgeDocument[] = [
  {
    id: "motion",
    title: "Motion guide",
    collection: "Design",
    description: "Transitions, delays and reduced motion.",
  },
  {
    id: "a11y",
    title: "Keyboard patterns",
    collection: "Design",
    description: "Arrow navigation and focus restoration.",
  },
  {
    id: "release",
    title: "Release checklist",
    collection: "Operations",
    description: "Review prototypes before promoting them.",
  },
]

export default function KnowledgeBaseBrowserExample() {
  const [selected, setSelected] = useState<KnowledgeDocument>()
  return (
    <>
      <KnowledgeBaseBrowser label="Team knowledge base" documents={documents} onSelect={setSelected} />
      {selected && <div role="status">Selected {selected.title}</div>}
    </>
  )
}
