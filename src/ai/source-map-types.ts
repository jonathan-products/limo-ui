import type { ReactNode } from "react"

export type SourceMapReviewStatus = "unreviewed" | "verified" | "flagged"
export type SourceMapProvenance = "source" | "not_in_input" | "lookup"

/**
 * A half-open UTF-16 code-unit range `[start, end)` into the exact source
 * string. Source segments are joined without separators. Include any intended
 * separators in the segment text and convert byte or code-point offsets first.
 * Neither endpoint may split a surrogate pair.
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
  /** Stable identity of the reviewed document. Change it when switching documents, even if text is identical.
   * Supply a stable key while source text streams; without one, text changes discard an active draft
   * and are treated as a new document when locating the selected field. An explicit key change restarts the progressive reveal. */
  documentKey?: string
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
