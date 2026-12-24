import { AdaptiveHeight, Button, SourceList } from "@limo-ui/react"
import { BookOpenText, CornerUpLeft, FileText, X } from "lucide-react"
import { useLayoutEffect, useRef } from "react"
import { useQuarry } from "./locale"
import type { Document } from "./desk"

export type Preview = (doc: Document, trigger: HTMLButtonElement) => void
interface SourceProps {
  documents: Document[]
  question?: string
  inDrawer?: boolean
  preparing: boolean
  active: string | null
  preview: Preview
  back: () => void
  close?: () => void
}
export function Sources({
  documents,
  active,
  preview,
  back,
  close,
  question,
  inDrawer,
  preparing,
}: SourceProps) {
  const { t, display, document } = useQuarry()
  const item = documents.find((doc) => doc.id === active)
  const passage = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (inDrawer && active && passage.current) {
      passage.current.focus({ preventScroll: true })
      passage.current.scrollIntoView({ block: "nearest" })
    }
  }, [active, inDrawer])
  return (
    <section className="quarry-sources" aria-label={t("Source details")}>
      <div className="quarry-line">
        <BookOpenText size={17} />
        <h3>{t("Sources")}</h3>
        <span>{documents.length}</span>
        {close && (
          <Button variant="ghost" iconOnly size="sm" aria-label={t("Close sources")} onClick={close}>
            <X size={16} />
          </Button>
        )}
      </div>
      {question && (
        <p className="quarry-origin" title={display(question)}>
          {display(question)}
        </p>
      )}
      <p className="quarry-caption">{t("Fictional records · Local simulation")}</p>
      <AdaptiveHeight>
        {item && (
          <section
            ref={passage}
            tabIndex={-1}
            key={item.id}
            className="quarry-extract"
            aria-label={t("Selected passage")}
          >
            <div className="quarry-line">
              <FileText size={15} />
              {t("Source")} {documents.indexOf(item) + 1} · {t(item.collection)} · {document(item).location}
            </div>
            <h4>{document(item).title}</h4>
            <blockquote>{document(item).excerpt}</blockquote>
            <Button variant="ghost" size="sm" onClick={back}>
              <CornerUpLeft size={14} />
              {preparing ? t("Back to question") : t("Back to claim")}
            </Button>
          </section>
        )}
      </AdaptiveHeight>
      {documents.length === 0 ? (
        <p className="quarry-no-sources" role="status">
          {!question
            ? t("Excerpts will appear here as you research.")
            : preparing
              ? t("Waiting for matching records…")
              : t("No records matched this question and scope.")}
        </p>
      ) : (
        <div className="quarry-index" data-reading={item ? documents.indexOf(item) + 1 : 0}>
          <SourceList
            label={t("Example sources")}
            sources={documents.map((doc) => ({
              ...document(doc),
              excerpt: undefined,
              publisher:
                (active === doc.id ? t("Selected · ") : "") +
                display(doc.publisher) +
                " · " +
                t(doc.collection),
            }))}
            onPreview={(source, trigger) =>
              preview(
                documents.find((doc) => doc.id === source.id)!,
                trigger,
              )
            }
          />
        </div>
      )}
    </section>
  )
}
