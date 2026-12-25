"use client"

import { clsx } from "clsx"
import { ArrowUpRight, BookOpen, RotateCcw } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge, Progress, type Tone } from "../controls/status.js"
import { Dialog, type DialogProps } from "../overlays/surfaces.js"
import { ActivityFrame, type ActivityMotion } from "./activity.js"

export {
  CitationClaim,
  InlineCitation,
  type CitationClaimProps,
  type InlineCitationGroupProps,
  type InlineCitationProps,
} from "./InlineCitation.js"

const researchCopy = {
  en: {
    noSources: "No sources yet.",
    preview: (title: string) => "Preview " + title,
    openSource: "Open source",
    noExcerpt: "No excerpt available.",
    noSteps: "No research steps.",
    summary: (complete: number, total: number, failed: number) =>
      complete + " of " + total + " complete" + (failed > 0 ? " · " + failed + " failed" : ""),
    retry: (title: string) => "Retry " + title,
    queued: "Queued",
    running: "Running",
    complete: "Complete",
    failed: "Failed",
    searchDocuments: "Search documents",
    collection: "Collection",
    allCollections: "All collections",
    noMatching: "No matching documents.",
    indexing: "Indexing",
    indexed: "Indexed",
    indexingLabel: (title: string) => title + " indexing",
    retryIndexing: "Retry indexing",
  },
  "zh-CN": {
    noSources: "暂无来源。",
    preview: (title: string) => "预览 " + title,
    openSource: "打开来源",
    noExcerpt: "暂无摘录。",
    noSteps: "暂无研究步骤。",
    summary: (complete: number, total: number, failed: number) =>
      "已完成 " + complete + " / " + total + " 步" + (failed > 0 ? " · " + failed + " 步失败" : ""),
    retry: (title: string) => "重试 " + title,
    queued: "排队中",
    running: "进行中",
    complete: "已完成",
    failed: "失败",
    searchDocuments: "搜索文档",
    collection: "资料库",
    allCollections: "全部资料库",
    noMatching: "没有匹配的文档。",
    indexing: "索引中",
    indexed: "已建立索引",
    indexingLabel: (title: string) => title + " 索引进度",
    retryIndexing: "重新建立索引",
  },
} satisfies Record<
  LimoLocale,
  {
    noSources: string
    preview: (title: string) => string
    openSource: string
    noExcerpt: string
    noSteps: string
    summary: (complete: number, total: number, failed: number) => string
    retry: (title: string) => string
    queued: string
    running: string
    complete: string
    failed: string
    searchDocuments: string
    collection: string
    allCollections: string
    noMatching: string
    indexing: string
    indexed: string
    indexingLabel: (title: string) => string
    retryIndexing: string
  }
>

function useResearchCopy() {
  const { locale } = useLimoLocale()
  return researchCopy[locale]
}

export interface ResearchSource {
  id: string
  title: string
  url?: string
  publisher?: string
  excerpt?: string
  location?: string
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

export interface SourceListProps {
  label: string
  sources: readonly ResearchSource[]
  onPreview?: (source: ResearchSource, trigger: HTMLButtonElement) => void
  emptyMessage?: ReactNode
  className?: string
}

export function SourceList({ label, sources, onPreview, emptyMessage, className }: SourceListProps) {
  const copy = useResearchCopy()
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
                    aria-label={copy.preview(source.title)}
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
        {!sources.length && <li>{emptyMessage === undefined ? copy.noSources : emptyMessage}</li>}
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

export function SourcePreview({ source, linkLabel, emptyMessage, trigger, ...props }: SourcePreviewProps) {
  const copy = useResearchCopy()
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
            {copy.preview(source.title)}
          </Button>
        ) : undefined)
      }
      footer={
        link && (
          <a className="limo-source-link" href={link}>
            {linkLabel ?? copy.openSource} <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )
      }
    >
      <p className="limo-source-excerpt">
        {source.excerpt ?? (emptyMessage === undefined ? copy.noExcerpt : emptyMessage)}
      </p>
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
  activity?: ActivityMotion
  className?: string
}

export function ResearchProgress({
  label,
  steps,
  onRetry,
  emptyMessage,
  activity = false,
  className,
}: ResearchProgressProps) {
  const copy = useResearchCopy()
  const complete = steps.filter((step) => step.status === "complete").length
  const failed = steps.filter((step) => step.status === "failed").length
  return (
    <section className={clsx("limo-research-progress", className)} aria-label={label}>
      <AdaptiveHeight contentClassName="limo-research-layout">
        {steps.length ? (
          <>
            <Progress aria-label={label} value={complete} max={steps.length} />
            <div className="limo-research-summary" role="status">
              {copy.summary(complete, steps.length, failed)}
            </div>
            <ol>
              {steps.map((step) => {
                const body = (
                  <>
                    <div className="limo-source-heading">
                      <span>{step.label}</span>
                      <Badge tone={researchStatus[step.status].tone}>{copy[step.status]}</Badge>
                      {step.status === "failed" && onRetry && (
                        <Button
                          size="sm"
                          variant="ghost"
                          iconOnly
                          aria-label={copy.retry(step.label)}
                          onClick={() => onRetry(step.id)}
                        >
                          <RotateCcw size={15} aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                    {step.detail && <div className="limo-research-detail">{step.detail}</div>}
                  </>
                )
                return (
                  <li key={step.id} aria-current={step.status === "running" ? "step" : undefined}>
                    {activity && step.status === "running" ? (
                      <ActivityFrame activity={activity} active>
                        <div className="limo-research-step-activity">{body}</div>
                      </ActivityFrame>
                    ) : (
                      body
                    )}
                  </li>
                )
              })}
            </ol>
          </>
        ) : (
          <span role="status">{emptyMessage === undefined ? copy.noSteps : emptyMessage}</span>
        )}
      </AdaptiveHeight>
    </section>
  )
}

export interface KnowledgeDocument {
  id: string
  title: string
  /** Stable collection identifier; use collectionLabel for translated presentation. */
  collection?: string
  collectionLabel?: string
  /** Stable alternate search words, including other supported languages. */
  searchAliases?: readonly string[]
  description?: string
}

export interface KnowledgeBaseBrowserProps {
  label: string
  documents: readonly KnowledgeDocument[]
  /** Use the full visible row as the accessible name instead of just the document title. */
  includeMetadataInName?: boolean
  onSelect: (document: KnowledgeDocument) => void
  searchLabel?: string
  collectionLabel?: string
  emptyMessage?: ReactNode
  className?: string
}

export function KnowledgeBaseBrowser({
  label,
  documents,
  includeMetadataInName = false,
  onSelect,
  searchLabel,
  collectionLabel,
  emptyMessage,
  className,
}: KnowledgeBaseBrowserProps) {
  const copy = useResearchCopy()
  const selectId = useId()
  const [query, setQuery] = useState("")
  const [collection, setCollection] = useState("")
  const collectionLabels = new Map<string, string>()
  for (const document of documents) {
    if (document.collection && !collectionLabels.has(document.collection)) {
      collectionLabels.set(document.collection, document.collectionLabel ?? document.collection)
    }
  }
  const collections = [...collectionLabels.keys()]
  const current = collections.includes(collection) ? collection : ""
  const needle = query.trim().toLocaleLowerCase()
  const results = documents.filter(
    (document) =>
      (!current || document.collection === current) &&
      [
        document.title,
        document.description ?? "",
        document.collection ?? "",
        document.collectionLabel ?? "",
        ...(document.searchAliases ?? []),
      ].some((text) => text.toLocaleLowerCase().includes(needle)),
  )
  return (
    <section className={clsx("limo-knowledge-browser", className)} aria-label={label}>
      <div className="limo-knowledge-controls">
        <Input
          type="search"
          aria-label={searchLabel ?? copy.searchDocuments}
          placeholder={searchLabel ?? copy.searchDocuments}
          value={query}
          onValueChange={setQuery}
        />
        {collections.length > 0 && (
          <>
            <label className="limo-research-hidden" htmlFor={selectId}>
              {collectionLabel ?? copy.collection}
            </label>
            <select
              className="limo-research-select"
              id={selectId}
              value={current}
              onChange={(event) => setCollection(event.currentTarget.value)}
            >
              <option value="">{copy.allCollections}</option>
              {collections.map((item) => (
                <option key={item} value={item}>
                  {collectionLabels.get(item)}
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
                <Button
                  variant="ghost"
                  aria-label={includeMetadataInName ? undefined : document.title}
                  onClick={() => onSelect(document)}
                >
                  <BookOpen size={16} aria-hidden="true" />
                  <span>
                    <strong>{document.title}</strong>
                    {document.description && <small>{document.description}</small>}
                  </span>
                  {document.collection && <Badge>{document.collectionLabel ?? document.collection}</Badge>}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status">{emptyMessage === undefined ? copy.noMatching : emptyMessage}</p>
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
  const copy = useResearchCopy()
  const state = indexingState[status]
  const amount =
    progress !== undefined && Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : null
  return (
    <div className={clsx("limo-document-indexing", className)}>
      <AdaptiveHeight contentClassName="limo-research-layout">
        <div className="limo-source-heading">
          <strong>{title}</strong>
          <Badge tone={state.tone} role="status">
            {copy[status]}
          </Badge>
        </div>
        {status === "indexing" && <Progress aria-label={copy.indexingLabel(title)} value={amount} />}
        {status === "failed" && (error || onRetry) && (
          <div className="limo-index-error">
            {error && <div>{error}</div>}
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                {copy.retryIndexing}
              </Button>
            )}
          </div>
        )}
      </AdaptiveHeight>
    </div>
  )
}
