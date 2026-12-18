"use client"

import { clsx } from "clsx"
import { ArrowUpRight, BookOpen, RotateCcw } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge, Progress, type Tone } from "../controls/status.js"
import { Dialog, type DialogProps } from "../overlays/surfaces.js"

export interface ResearchSource {
  id: string
  title: string
  url?: string
  publisher?: string
  excerpt?: string
}

function sourceUrl(url: string | undefined) {
  if (!url?.trim()) return undefined
  try {
    const protocol = new URL(url, "https://limo.invalid").protocol
    return protocol === "https:" || protocol === "http:" ? url : undefined
  } catch {
    return undefined
  }
}

export interface InlineCitationProps {
  source: ResearchSource
  index?: number
  className?: string
}

export function InlineCitation({ source, index, className }: InlineCitationProps) {
  const url = sourceUrl(source.url)
  const text = index === undefined ? source.title : "[" + index + "]"
  const style = clsx("limo-inline-citation", className)
  return url ? (
    <a
      href={url}
      className={style}
      aria-label={index === undefined ? undefined : index + ". " + source.title}
    >
      {text}
    </a>
  ) : (
    <span className={style} title={index === undefined ? undefined : source.title}>
      {text}
    </span>
  )
}

export interface SourceListProps {
  label: string
  sources: readonly ResearchSource[]
  onPreview?: (source: ResearchSource, trigger: HTMLButtonElement) => void
  emptyMessage?: ReactNode
  className?: string
}

export function SourceList({
  label,
  sources,
  onPreview,
  emptyMessage = "No sources yet.",
  className,
}: SourceListProps) {
  return (
    <AdaptiveHeight>
      <ol className={clsx("limo-source-list", className)} aria-label={label}>
        {sources.map((source) => {
          const url = sourceUrl(source.url)
          return (
            <li key={source.id}>
              <div className="limo-source-heading">
                {url ? (
                  <a href={url}>
                    {source.title} <ArrowUpRight size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <strong>{source.title}</strong>
                )}
                {onPreview && (
                  <Button
                    size="sm"
                    variant="ghost"
                    iconOnly
                    aria-label={"Preview " + source.title}
                    onClick={(event) => onPreview(source, event.currentTarget)}
                  >
                    <BookOpen size={15} aria-hidden="true" />
                  </Button>
                )}
              </div>
              {source.publisher && <small>{source.publisher}</small>}
              {source.excerpt && <p>{source.excerpt}</p>}
            </li>
          )
        })}
        {!sources.length && <li>{emptyMessage}</li>}
      </ol>
    </AdaptiveHeight>
  )
}

export interface SourcePreviewProps extends Pick<
  DialogProps,
  "open" | "onOpenChange" | "trigger" | "className" | "finalFocus"
> {
  source: ResearchSource
  linkLabel?: string
  emptyMessage?: ReactNode
}

export function SourcePreview({
  source,
  linkLabel = "Open source",
  emptyMessage = "No excerpt available.",
  trigger,
  ...props
}: SourcePreviewProps) {
  const link = sourceUrl(source.url)
  return (
    <Dialog
      {...props}
      title={source.title}
      description={source.publisher}
      trigger={
        trigger ??
        (props.open === undefined ? (
          <Button variant="secondary" size="sm">
            Preview {source.title}
          </Button>
        ) : undefined)
      }
      footer={
        link && (
          <a className="limo-source-link" href={link}>
            {linkLabel} <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )
      }
    >
      <p className="limo-source-excerpt">{source.excerpt ?? emptyMessage}</p>
    </Dialog>
  )
}

export type ResearchStepStatus = "queued" | "running" | "complete" | "failed"

export interface ResearchStep {
  id: string
  label: string
  status: ResearchStepStatus
  detail?: ReactNode
}

const researchStatus = {
  queued: { label: "Queued", tone: "neutral" },
  running: { label: "Running", tone: "accent" },
  complete: { label: "Complete", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
} satisfies Record<ResearchStepStatus, { label: string; tone: Tone }>

export interface ResearchProgressProps {
  label: string
  steps: readonly ResearchStep[]
  onRetry?: (id: string) => void
  emptyMessage?: ReactNode
  className?: string
}

export function ResearchProgress({
  label,
  steps,
  onRetry,
  emptyMessage = "No research steps.",
  className,
}: ResearchProgressProps) {
  const complete = steps.filter((step) => step.status === "complete").length
  const failed = steps.filter((step) => step.status === "failed").length
  return (
    <section className={clsx("limo-research-progress", className)} aria-label={label}>
      <AdaptiveHeight contentClassName="limo-research-layout">
        {steps.length ? (
          <>
            <Progress aria-label={label} value={complete} max={steps.length} />
            <div className="limo-research-summary" role="status">
              {complete} of {steps.length} complete{failed > 0 ? " · " + failed + " failed" : ""}
            </div>
            <ol>
              {steps.map((step) => (
                <li key={step.id} aria-current={step.status === "running" ? "step" : undefined}>
                  <div className="limo-source-heading">
                    <span>{step.label}</span>
                    <Badge tone={researchStatus[step.status].tone}>
                      {researchStatus[step.status].label}
                    </Badge>
                    {step.status === "failed" && onRetry && (
                      <Button
                        size="sm"
                        variant="ghost"
                        iconOnly
                        aria-label={"Retry " + step.label}
                        onClick={() => onRetry(step.id)}
                      >
                        <RotateCcw size={15} aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                  {step.detail && <div className="limo-research-detail">{step.detail}</div>}
                </li>
              ))}
            </ol>
          </>
        ) : (
          <span role="status">{emptyMessage}</span>
        )}
      </AdaptiveHeight>
    </section>
  )
}

export interface KnowledgeDocument {
  id: string
  title: string
  collection?: string
  description?: string
}

export interface KnowledgeBaseBrowserProps {
  label: string
  documents: readonly KnowledgeDocument[]
  onSelect: (document: KnowledgeDocument) => void
  searchLabel?: string
  collectionLabel?: string
  emptyMessage?: ReactNode
  className?: string
}

export function KnowledgeBaseBrowser({
  label,
  documents,
  onSelect,
  searchLabel = "Search documents",
  collectionLabel = "Collection",
  emptyMessage = "No matching documents.",
  className,
}: KnowledgeBaseBrowserProps) {
  const selectId = useId()
  const [query, setQuery] = useState("")
  const [collection, setCollection] = useState("")
  const collections = [...new Set(documents.flatMap((document) => document.collection || []))]
  const current = collections.includes(collection) ? collection : ""
  const needle = query.trim().toLocaleLowerCase()
  const results = documents.filter(
    (document) =>
      (!current || document.collection === current) &&
      [document.title, document.description ?? "", document.collection ?? ""].some((text) =>
        text.toLocaleLowerCase().includes(needle),
      ),
  )
  return (
    <section className={clsx("limo-knowledge-browser", className)} aria-label={label}>
      <div className="limo-knowledge-controls">
        <Input
          type="search"
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={query}
          onValueChange={setQuery}
        />
        {collections.length > 0 && (
          <>
            <label className="limo-research-hidden" htmlFor={selectId}>
              {collectionLabel}
            </label>
            <select
              className="limo-research-select"
              id={selectId}
              value={current}
              onChange={(event) => setCollection(event.currentTarget.value)}
            >
              <option value="">All collections</option>
              {collections.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </>
        )}
      </div>
      <AdaptiveHeight className="limo-knowledge-results">
        {results.length ? (
          <ul>
            {results.map((document) => (
              <li key={document.id}>
                <Button variant="ghost" aria-label={document.title} onClick={() => onSelect(document)}>
                  <BookOpen size={16} aria-hidden="true" />
                  <span>
                    <strong>{document.title}</strong>
                    {document.description && <small>{document.description}</small>}
                  </span>
                  {document.collection && <Badge>{document.collection}</Badge>}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status">{emptyMessage}</p>
        )}
      </AdaptiveHeight>
    </section>
  )
}

export type DocumentIndexingState = "queued" | "indexing" | "indexed" | "failed"

const indexingState = {
  queued: { label: "Queued", tone: "neutral" },
  indexing: { label: "Indexing", tone: "accent" },
  indexed: { label: "Indexed", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
} satisfies Record<DocumentIndexingState, { label: string; tone: Tone }>

export interface DocumentIndexingStatusProps {
  title: string
  status: DocumentIndexingState
  progress?: number
  error?: ReactNode
  onRetry?: () => void
  className?: string
}

export function DocumentIndexingStatus({
  title,
  status,
  progress,
  error,
  onRetry,
  className,
}: DocumentIndexingStatusProps) {
  const state = indexingState[status]
  const amount =
    progress !== undefined && Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : null
  return (
    <div className={clsx("limo-document-indexing", className)}>
      <AdaptiveHeight contentClassName="limo-research-layout">
        <div className="limo-source-heading">
          <strong>{title}</strong>
          <Badge tone={state.tone} role="status">
            {state.label}
          </Badge>
        </div>
        {status === "indexing" && <Progress aria-label={title + " indexing"} value={amount} />}
        {status === "failed" && (error || onRetry) && (
          <div className="limo-index-error">
            {error && <div>{error}</div>}
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Retry indexing
              </Button>
            )}
          </div>
        )}
      </AdaptiveHeight>
    </div>
  )
}
