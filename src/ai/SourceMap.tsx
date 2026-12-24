"use client"

import { clsx } from "clsx"
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { EmptyState } from "../controls/EmptyState.js"
import { Input } from "../controls/fields.js"
import { Alert, Badge, Skeleton, Spinner, type Tone } from "../controls/status.js"
import { useLimoLocale } from "../locale.js"
import { sourceMapMessages } from "./source-map-messages.js"

export type SourceMapReviewStatus = "unreviewed" | "verified" | "flagged"
export type SourceMapProvenance = "source" | "not_in_input" | "lookup"

/**
 * A half-open UTF-16 code-unit range `[start, end)` into the exact source
 * string. Source segments are joined without separators. Include any intended
 * separators in the segment text and convert byte or code-point offsets first.
 */
export interface SourceMapSpan {
  start: number
  end: number
}

export interface SourceMapField {
  id: string
  label: string
  value: string
  type?: string
  spans?: readonly SourceMapSpan[]
  provenance?: SourceMapProvenance
  lookupSource?: string
  correctedValue?: string
  /** 0–1 fraction, or a 0–100 percentage. */
  confidence?: number
  reviewStatus?: SourceMapReviewStatus
}

export type SourceMapSourceSegment = string | { id?: string; text: string }
export type SourceMapSourceText = string | readonly SourceMapSourceSegment[]

export interface SourceMapProps {
  sourceText: SourceMapSourceText
  fields: readonly SourceMapField[]
  selectedFieldId?: string | null
  defaultSelectedFieldId?: string | null
  onSelectedFieldChange?: (id: string | null) => void
  onSelectField?: (id: string) => void
  onVerify?: (id: string) => void
  onFlag?: (id: string) => void
  onCorrectField?: (id: string, nextValue: string) => void
  onRevertField?: (id: string) => void
  streaming?: boolean
  onCancel?: () => void
  loading?: boolean
  error?: ReactNode
  onRetry?: () => void
  emptyMessage?: ReactNode
  title?: ReactNode
  sourceLabel?: ReactNode
  fieldsLabel?: ReactNode
  className?: string
}

interface NormalizedSpan {
  start: number
  end: number
  fieldId: string
}

interface SourceSlice {
  start: number
  end: number
  text: string
  fieldIds: string[]
}

const reviewTone: Record<SourceMapReviewStatus, Tone> = {
  unreviewed: "neutral",
  verified: "success",
  flagged: "warning",
}

export function flattenSourceText(sourceText: SourceMapSourceText): string {
  if (typeof sourceText === "string") return sourceText
  return sourceText.map((segment) => (typeof segment === "string" ? segment : segment.text)).join("")
}

export function normalizeSpans(fields: readonly SourceMapField[], sourceLength: number): NormalizedSpan[] {
  const spans: NormalizedSpan[] = []
  for (const field of fields) {
    if (field.provenance ? field.provenance !== "source" : field.lookupSource) continue
    for (const span of field.spans ?? []) {
      if (!Number.isFinite(span.start) || !Number.isFinite(span.end)) continue
      const start = Math.max(0, Math.min(sourceLength, Math.floor(span.start)))
      const end = Math.max(0, Math.min(sourceLength, Math.floor(span.end)))
      if (end > start) spans.push({ start, end, fieldId: field.id })
    }
  }
  return spans
}

export function sliceSource(text: string, spans: readonly NormalizedSpan[]): SourceSlice[] {
  if (!text) return []
  const bounds = new Set<number>([0, text.length])
  for (const span of spans) {
    bounds.add(span.start)
    bounds.add(span.end)
  }
  const points = [...bounds].sort((a, b) => a - b)
  const slices: SourceSlice[] = []
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index]!
    const end = points[index + 1]!
    if (end <= start) continue
    const fieldIds = [
      ...new Set(spans.filter((span) => span.start < end && span.end > start).map((span) => span.fieldId)),
    ]
    slices.push({ start, end, text: text.slice(start, end), fieldIds })
  }
  return slices
}

function prefersReducedMotion(view: Window | null | undefined) {
  return Boolean(view?.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)")
    if (!media) return
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener?.("change", update)
    return () => media.removeEventListener?.("change", update)
  }, [])
  return reduced
}

function confidenceLabel(confidence: number) {
  const percent = confidence <= 1 ? Math.round(confidence * 100) : Math.round(confidence)
  return Math.max(0, Math.min(100, percent)) + "%"
}

function displayValue(field: SourceMapField) {
  return field.correctedValue ?? field.value
}

function fieldHasSpans(field: SourceMapField, spans: readonly NormalizedSpan[]) {
  return spans.some((span) => span.fieldId === field.id)
}

function provenanceOf(field: SourceMapField, spans: readonly NormalizedSpan[]): SourceMapProvenance {
  const provenance = field.provenance ?? (field.lookupSource ? "lookup" : "source")
  if (provenance !== "source") return provenance
  return fieldHasSpans(field, spans) ? "source" : "not_in_input"
}

function reviewStatusOf(field: SourceMapField): SourceMapReviewStatus {
  return field.reviewStatus ?? "unreviewed"
}

function scrollNodeIntoPane(pane: HTMLElement | null, node: HTMLElement | null, reduced: boolean) {
  if (!pane || !node) return
  const paneRect = pane.getBoundingClientRect()
  const nodeRect = node.getBoundingClientRect()
  const overflowTop = nodeRect.top < paneRect.top + 8
  const overflowBottom = nodeRect.bottom > paneRect.bottom - 8
  if (!overflowTop && !overflowBottom) return
  const nextTop = Math.max(
    0,
    pane.scrollTop + (nodeRect.top - paneRect.top) - pane.clientHeight / 2 + nodeRect.height / 2,
  )
  const behavior: ScrollBehavior = reduced ? "auto" : "smooth"
  if (typeof pane.scrollTo === "function") pane.scrollTo({ top: nextTop, behavior })
  else pane.scrollTop = nextTop
}

function SourceMapSkeleton() {
  return (
    <div className="limo-source-map-skeleton" aria-hidden="true">
      <div className="limo-source-map-pane">
        <Skeleton className="limo-source-map-skel-line" />
        <Skeleton className="limo-source-map-skel-line" />
        <Skeleton className="limo-source-map-skel-line limo-source-map-skel-short" />
        <Skeleton className="limo-source-map-skel-block" />
      </div>
      <div className="limo-source-map-pane">
        <Skeleton className="limo-source-map-skel-block" />
        <Skeleton className="limo-source-map-skel-line" />
        <Skeleton className="limo-source-map-skel-line" />
        <Skeleton className="limo-source-map-skel-line limo-source-map-skel-short" />
      </div>
    </div>
  )
}

export function SourceMap(props: SourceMapProps) {
  const { locale } = useLimoLocale()
  const copy = sourceMapMessages[locale]
  const {
    sourceText,
    fields,
    selectedFieldId,
    defaultSelectedFieldId = null,
    onSelectedFieldChange,
    onSelectField,
    onVerify,
    onFlag,
    onCorrectField,
    onRevertField,
    streaming = false,
    onCancel,
    loading = false,
    error,
    onRetry,
    emptyMessage = copy.emptyMessage,
    title = copy.title,
    sourceLabel = copy.sourceLabel,
    fieldsLabel = copy.fieldsLabel,
    className,
  } = props
  const reactId = useId()
  const titleId = reactId + "-title"
  const sourcePane = useRef<HTMLDivElement>(null)
  const fieldPane = useRef<HTMLDivElement>(null)
  const fieldButtons = useRef(new Map<string, HTMLButtonElement>())
  const pointerSelection = useRef<{ id: string; focused: boolean } | null>(null)
  const spanNodes = useRef(new Map<string, HTMLElement>())
  const editInput = useRef<HTMLInputElement>(null)
  const reducedMotion = usePrefersReducedMotion()
  const source = useMemo(() => flattenSourceText(sourceText), [sourceText])
  const spans = useMemo(() => normalizeSpans(fields, source.length), [fields, source.length])
  const slices = useMemo(() => sliceSource(source, spans), [source, spans])
  const fieldById = useMemo(() => new Map(fields.map((field) => [field.id, field])), [fields])

  const [uncontrolledSelected, setUncontrolledSelected] = useState<string | null>(defaultSelectedFieldId)
  const selectedId = selectedFieldId === undefined ? uncontrolledSelected : selectedFieldId
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [revealedCount, setRevealedCount] = useState(0)

  const visibleFields = streaming && !reducedMotion ? fields.slice(0, revealedCount) : fields
  const selectedField = selectedId ? (fieldById.get(selectedId) ?? null) : null
  const highlightId = hoveredId ?? selectedId
  const verifiedCount = fields.filter((field) => reviewStatusOf(field) === "verified").length

  const selectField = useCallback(
    (id: string | null) => {
      if (selectedFieldId === undefined) setUncontrolledSelected(id)
      onSelectedFieldChange?.(id)
      if (id) onSelectField?.(id)
    },
    [onSelectField, onSelectedFieldChange, selectedFieldId],
  )

  useEffect(() => {
    if (!streaming) {
      setRevealedCount(0)
      return
    }
    if (reducedMotion) {
      setRevealedCount(fields.length)
      return
    }
    setRevealedCount((count) => Math.min(count, fields.length))
  }, [fields.length, reducedMotion, streaming])

  useEffect(() => {
    if (!streaming || reducedMotion) return
    if (revealedCount >= fields.length) return
    const timer = window.setTimeout(() => setRevealedCount((count) => count + 1), 280)
    return () => window.clearTimeout(timer)
  }, [fields.length, reducedMotion, revealedCount, streaming])

  useEffect(() => {
    if (!selectedId) return
    const reduced = reducedMotion || prefersReducedMotion(window)
    const firstSpan = spanNodes.current.get(selectedId)
    scrollNodeIntoPane(sourcePane.current, firstSpan ?? null, reduced)
    const fieldNode = fieldButtons.current.get(selectedId) ?? null
    scrollNodeIntoPane(fieldPane.current, fieldNode, reduced)
  }, [reducedMotion, selectedId, visibleFields.length])

  useEffect(() => {
    if (editingId) editInput.current?.focus()
  }, [editingId])

  function startEdit(field: SourceMapField) {
    selectField(field.id)
    setEditingId(field.id)
    setDraft(displayValue(field))
  }

  function cancelEdit(fieldId: string) {
    setEditingId(null)
    setDraft("")
    queueMicrotask(() => fieldButtons.current.get(fieldId)?.focus())
  }

  function saveEdit(fieldId: string) {
    const next = draft.trim()
    if (!next) return
    onCorrectField?.(fieldId, next)
    setEditingId(null)
    setDraft("")
    queueMicrotask(() => fieldButtons.current.get(fieldId)?.focus())
  }

  function moveSelection(currentId: string, direction: -1 | 1 | "home" | "end") {
    if (!visibleFields.length) return
    const index = visibleFields.findIndex((field) => field.id === currentId)
    let nextIndex = index
    if (direction === "home") nextIndex = 0
    else if (direction === "end") nextIndex = visibleFields.length - 1
    else nextIndex = Math.max(0, Math.min(visibleFields.length - 1, index + direction))
    const next = visibleFields[nextIndex]
    if (!next) return
    fieldButtons.current.get(next.id)?.focus()
  }

  function onFieldKeyDown(event: KeyboardEvent<HTMLButtonElement>, fieldId: string) {
    if (event.key === "ArrowDown") {
      event.preventDefault()
      moveSelection(fieldId, 1)
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      moveSelection(fieldId, -1)
    } else if (event.key === "Home") {
      event.preventDefault()
      moveSelection(fieldId, "home")
    } else if (event.key === "End") {
      event.preventDefault()
      moveSelection(fieldId, "end")
    }
  }

  function activateSlice(fieldIds: readonly string[]) {
    if (!fieldIds.length) return
    if (selectedId && fieldIds.includes(selectedId) && fieldIds.length > 1) {
      const index = fieldIds.indexOf(selectedId)
      selectField(fieldIds[(index + 1) % fieldIds.length]!)
      return
    }
    selectField(fieldIds[0]!)
  }

  const showWorkspace = !loading && (visibleFields.length > 0 || Boolean(source) || streaming)
  const showEmpty = !loading && !error && !streaming && fields.length === 0

  return (
    <section
      className={clsx("limo-source-map", className)}
      aria-labelledby={titleId}
      aria-busy={loading || streaming || undefined}
    >
      <header className="limo-source-map-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {fields.length > 0 && (
            <p className="limo-source-map-progress" role="status">
              {copy.progress(verifiedCount, fields.length)}
            </p>
          )}
        </div>
        {streaming && (
          <div className="limo-source-map-streaming">
            <Spinner size={14} aria-label={copy.extracting} />
            <span>{copy.extractingStatus}</span>
            {onCancel && (
              <Button size="sm" variant="secondary" onClick={onCancel}>
                {copy.cancel}
              </Button>
            )}
          </div>
        )}
      </header>

      {error && (
        <Alert tone="danger" title={copy.errorTitle}>
          <div className="limo-source-map-error">
            <div>{error}</div>
            {onRetry && (
              <Button size="sm" variant="secondary" onClick={onRetry}>
                {copy.retry}
              </Button>
            )}
          </div>
        </Alert>
      )}

      {loading ? (
        <div role="status" className="limo-source-map-loading">
          {copy.loading}
          <SourceMapSkeleton />
        </div>
      ) : showEmpty ? (
        <EmptyState title={copy.emptyTitle} description={emptyMessage} headingLevel={3} />
      ) : showWorkspace ? (
        <div className="limo-source-map-layout">
          <div className="limo-source-map-pane">
            <h3>{fieldsLabel}</h3>
            <AdaptiveHeight>
              <div
                ref={fieldPane}
                className="limo-source-map-fields"
                role="group"
                aria-label={typeof fieldsLabel === "string" ? fieldsLabel : copy.fieldsLabel}
              >
                {visibleFields.map((field) => {
                  const provenance = provenanceOf(field, spans)
                  const review = reviewStatusOf(field)
                  const selected = field.id === selectedId
                  const hovered = field.id === hoveredId
                  const editing = field.id === editingId
                  const corrected = field.correctedValue != null && field.correctedValue !== field.value
                  const missing = provenance === "not_in_input"
                  return (
                    <div
                      key={field.id}
                      className="limo-source-map-field"
                      data-selected={selected || undefined}
                      data-hovered={hovered || undefined}
                      data-review={review}
                      data-provenance={provenance}
                      onMouseEnter={() => setHoveredId(field.id)}
                      onMouseLeave={() =>
                        setHoveredId((current) => (current === field.id ? null : current))
                      }
                    >
                      <button
                        type="button"
                        id={reactId + "-field-" + field.id}
                        ref={(node) => {
                          if (node) fieldButtons.current.set(field.id, node)
                          else fieldButtons.current.delete(field.id)
                        }}
                        className="limo-source-map-field-main"
                        aria-current={selected ? "true" : undefined}
                        aria-pressed={selected}
                        onPointerDown={(event) => {
                          pointerSelection.current = event.button === 0 ? { id: field.id, focused: false } : null
                        }}
                        onPointerCancel={() => {
                          pointerSelection.current = null
                        }}
                        onClick={(event) => {
                          const pointer = pointerSelection.current
                          pointerSelection.current = null
                          // Pointer activation may already have selected through focus.
                          // Keyboard and non-focusing clicks still select here.
                          if (event.detail === 0 || pointer?.id !== field.id || !pointer.focused) selectField(field.id)
                        }}
                        onFocus={() => {
                          if (pointerSelection.current?.id === field.id) {
                            pointerSelection.current = { id: field.id, focused: true }
                          }
                          selectField(field.id)
                        }}
                        onKeyDown={(event) => onFieldKeyDown(event, field.id)}
                      >
                        <span className="limo-source-map-field-label">
                          {field.label}
                          {field.type && <span className="limo-source-map-type">{field.type}</span>}
                        </span>
                        <span className="limo-source-map-field-value">
                          {corrected ? (
                            <>
                              <del>
                                <span className="limo-visually-hidden">{copy.originalValue}</span>
                                {field.value}
                              </del>
                              <ins>
                                <span className="limo-visually-hidden">{copy.correctedTo}</span>
                                {field.correctedValue}
                              </ins>
                            </>
                          ) : (
                            displayValue(field)
                          )}
                        </span>
                        <span className="limo-source-map-badges">
                          {field.confidence != null && (
                            <Badge tone="accent">{confidenceLabel(field.confidence)}</Badge>
                          )}
                          <Badge tone={reviewTone[review]}>{copy.review[review]}</Badge>
                          {missing && <Badge tone="warning">{copy.missing}</Badge>}
                          {provenance === "lookup" && (
                            <Badge tone="accent">{field.lookupSource ?? copy.lookup}</Badge>
                          )}
                          {missing && <span className="limo-source-map-missing">{copy.noSpan}</span>}
                        </span>
                      </button>
                      {editing ? (
                        <div className="limo-source-map-edit">
                          <Input
                            ref={editInput}
                            aria-label={copy.correct(field.label)}
                            value={draft}
                            onChange={(event) => setDraft(event.currentTarget.value)}
                            onKeyDown={(event) => {
                              if (event.nativeEvent.isComposing || event.keyCode === 229) return
                              if (event.key === "Enter") {
                                event.preventDefault()
                                saveEdit(field.id)
                              } else if (event.key === "Escape") {
                                event.preventDefault()
                                cancelEdit(field.id)
                              }
                            }}
                          />
                          <Button size="sm" type="button" onClick={() => saveEdit(field.id)}>
                            {copy.save}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            type="button"
                            onClick={() => cancelEdit(field.id)}
                          >
                            {copy.cancel}
                          </Button>
                        </div>
                      ) : (
                        <div className="limo-source-map-actions">
                          {onVerify && (
                            <Button
                              size="sm"
                              variant={review === "verified" ? "secondary" : "ghost"}
                              aria-pressed={review === "verified"}
                              onClick={() => onVerify(field.id)}
                            >
                              {copy.verify}
                            </Button>
                          )}
                          {onFlag && (
                            <Button
                              size="sm"
                              variant={review === "flagged" ? "secondary" : "ghost"}
                              aria-pressed={review === "flagged"}
                              onClick={() => onFlag(field.id)}
                            >
                              {copy.flag}
                            </Button>
                          )}
                          {onCorrectField && (
                            <Button size="sm" variant="ghost" onClick={() => startEdit(field)}>
                              {copy.edit}
                            </Button>
                          )}
                          {corrected && onRevertField && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={(event) => {
                                const button = event.currentTarget
                                if (button === button.ownerDocument.activeElement) {
                                  fieldButtons.current.get(field.id)?.focus()
                                }
                                onRevertField(field.id)
                              }}
                            >
                              {copy.revert}
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
                {streaming && visibleFields.length < fields.length && (
                  <p className="limo-source-map-pending" role="status">
                    {copy.waiting}
                  </p>
                )}
              </div>
            </AdaptiveHeight>
          </div>

          <div className="limo-source-map-pane">
            <h3>{sourceLabel}</h3>
            <div
              ref={sourcePane}
              className="limo-source-map-source"
              tabIndex={0}
              role="region"
              aria-label={typeof sourceLabel === "string" ? sourceLabel : copy.sourceLabel}
            >
              {selectedField && provenanceOf(selectedField, spans) === "not_in_input" && (
                <p className="limo-source-map-unmapped" role="status">
                  {copy.unmapped(selectedField.label)}
                </p>
              )}
              {source ? (
                <p className="limo-source-map-text">
                  {slices.map((slice) => {
                    if (!slice.fieldIds.length) {
                      return <span key={slice.start + ":" + slice.end}>{slice.text}</span>
                    }
                    const labels = slice.fieldIds
                      .map((id) => fieldById.get(id)?.label)
                      .filter(Boolean)
                      .join(", ")
                    const active = Boolean(highlightId && slice.fieldIds.includes(highlightId))
                    const selected = Boolean(selectedId && slice.fieldIds.includes(selectedId))
                    const firstId = slice.fieldIds[0]!
                    return (
                      <mark
                        key={slice.start + ":" + slice.end}
                        ref={(node) => {
                          for (const id of slice.fieldIds) {
                            if (node && !spanNodes.current.has(id)) spanNodes.current.set(id, node)
                          }
                          if (!node) {
                            for (const id of slice.fieldIds) {
                              if (spanNodes.current.get(id)?.dataset.start === String(slice.start)) {
                                spanNodes.current.delete(id)
                              }
                            }
                          }
                        }}
                        data-start={slice.start}
                        data-end={slice.end}
                        data-active={active || undefined}
                        data-selected={selected || undefined}
                        data-fields={slice.fieldIds.join(" ")}
                        tabIndex={0}
                        role="button"
                        aria-pressed={selected}
                        aria-label={copy.span(labels, slice.text)}
                        onClick={() => activateSlice(slice.fieldIds)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            activateSlice(slice.fieldIds)
                          }
                        }}
                        onMouseEnter={() => setHoveredId(firstId)}
                        onMouseLeave={() =>
                          setHoveredId((current) =>
                            current && slice.fieldIds.includes(current) ? null : current,
                          )
                        }
                      >
                        {slice.text}
                      </mark>
                    )
                  })}
                </p>
              ) : (
                <p className="limo-source-map-empty-source">{copy.emptySource}</p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
