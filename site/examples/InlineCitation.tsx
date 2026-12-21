import { useRef, useState } from "react"
import { CitationClaim, InlineCitation, SourcePreview, type ResearchSource } from "@limo-ui/react"

const references: readonly ResearchSource[] = [
  {
    id: "stepper",
    title: "Stepper notes",
    publisher: "Limo UI",
    url: "https://limoui.com/#/components/Stepper",
    excerpt: "Keep the active marker in place while the current step changes.",
  },
  {
    id: "popover",
    title: "Popup motion",
    publisher: "Limo UI",
    url: "https://limoui.com/#/components/Popover",
    excerpt: "Open from the trigger and let the surface grow with its content.",
  },
  {
    id: "tree",
    title: "Focus treatment",
    publisher: "Limo UI",
    url: "https://limoui.com/#/components/TreeView",
    excerpt: "Keep the focused row visible as the list changes.",
  },
]

const handbook: ResearchSource = {
  id: "handbook",
  title: "Motion handbook",
  publisher: "Design library",
  location: "Page 3",
  excerpt: "Keep keyboard focus visible throughout the interaction.",
}

export default function InlineCitationExample() {
  const trigger = useRef<HTMLButtonElement>(null)
  const [preview, setPreview] = useState<ResearchSource>()
  const [previewOpen, setPreviewOpen] = useState(false)

  function openPreview(source: ResearchSource, citation: HTMLButtonElement) {
    trigger.current = citation
    setPreview(source)
    setPreviewOpen(true)
  }

  return (
    <div>
      <p>
        <CitationClaim>
          Keep the focus target stationary as nearby controls change.{" "}
          <InlineCitation sources={references} label="Design references" />
        </CitationClaim>
      </p>
      <p>
        <CitationClaim>
          The internal handbook describes the same focus treatment.{" "}
          <InlineCitation source={handbook} onPreview={openPreview} />
        </CitationClaim>
      </p>
      {preview && (
        <SourcePreview
          source={preview}
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          finalFocus={trigger}
        />
      )}
    </div>
  )
}
