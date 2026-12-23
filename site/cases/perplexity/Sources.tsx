import { AdaptiveHeight, Button, SourceList } from "@limo-ui/react"
import { BookOpenText, CornerUpLeft, FileText, X } from "lucide-react"
import type { Document } from "./desk"

export type Preview = (doc: Document, trigger: HTMLButtonElement) => void
interface SourceProps {
  documents: Document[]
  active: string | null
  preview: Preview
  back: () => void
  close?: () => void
}
export function Sources({ documents, active, preview, back, close }: SourceProps) {
  const item = documents.find((doc) => doc.id === active)
  return (
    <section className="quarry-sources" aria-label="Source details">
      <div className="quarry-line">
        <BookOpenText size={17} />
        <h3>Sources</h3>
        <span>{documents.length}</span>
        {close && (
          <Button variant="ghost" iconOnly size="sm" aria-label="Close sources" onClick={close}>
            <X size={16} />
          </Button>
        )}
      </div>
      <p className="quarry-caption">Fictional records · Local simulation</p>
      <AdaptiveHeight>
        {item && (
          <section key={item.id} className="quarry-extract" aria-label="Selected passage">
            <div className="quarry-line">
              <FileText size={15} />
              Source {documents.indexOf(item) + 1} · {item.location}
            </div>
            <h4>{item.title}</h4>
            <blockquote>{item.excerpt}</blockquote>
            <Button variant="ghost" size="sm" onClick={back}>
              <CornerUpLeft size={14} />
              Back to claim
            </Button>
          </section>
        )}
      </AdaptiveHeight>
      <SourceList
        label="Example sources"
        sources={documents.map((doc) => ({
          ...doc,
          excerpt: undefined,
          publisher: doc.publisher + " · " + doc.collection,
        }))}
        emptyMessage="Excerpts will appear here as you research."
        onPreview={(source, trigger) =>
          preview(
            documents.find((doc) => doc.id === source.id)!,
            trigger,
          )
        }
      />
    </section>
  )
}
