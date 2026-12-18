import { SourceList, SourcePreview, type ResearchSource } from "@limo-ui/react"
import { useRef, useState } from "react"

const sources: ResearchSource[] = [
  {
    id: "motion",
    title: "Motion playground",
    url: "#/",
    publisher: "Limo UI",
    excerpt: "Compare three theme presets and their motion.",
  },
  {
    id: "button",
    title: "Button reference",
    url: "#/components/Button",
    publisher: "Limo UI",
    excerpt: "Test disabled, busy and pressed states.",
  },
]

export default function SourceListExample() {
  const trigger = useRef<HTMLButtonElement>(null)
  const [source, setSource] = useState<ResearchSource>()
  const [open, setOpen] = useState(false)
  return (
    <>
      <SourceList
        label="References"
        sources={sources}
        onPreview={(next, button) => {
          trigger.current = button
          setSource(next)
          setOpen(true)
        }}
      />
      {source && <SourcePreview source={source} finalFocus={trigger} open={open} onOpenChange={setOpen} />}
    </>
  )
}
