"use client"

import { clsx } from "clsx"
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Alert, Badge, Skeleton } from "../controls/status.js"
import { EmptyState } from "../controls/EmptyState.js"
import { LiveRegion } from "../foundations/content.js"
import { useLimoLocale } from "../locale.js"
import {
  clampUnit,
  confidenceGateMessages,
  confidenceGatePresets,
  decimalsForStep,
  formatPercent,
  formatUnit,
  histogramBins,
  normalizeStep,
  outcomeLabel,
  prepareDecisions,
  snapThreshold,
  summarizeDecisions,
  zoneLabel,
  type ConfidenceDecision,
  type ConfidenceGateMessages,
  type ConfidenceGatePreset,
  type PreparedDecision,
} from "./confidence-gate.js"

export type { ConfidenceDecision, ConfidenceGateMessages, ConfidenceGatePreset } from "./confidence-gate.js"

export interface ConfidenceGateProps {
  decisions: readonly ConfidenceDecision[]
  /** Controlled threshold from 0 through 1. */
  threshold?: number
  /** Starting threshold and the value restored by an uncontrolled reset. Defaults to 0.75. */
  defaultThreshold?: number
  step?: number
  onThresholdChange?: (threshold: number) => void
  onThresholdCommit?: (threshold: number) => void
  /** Alias for onThresholdChange. */
  onChange?: (threshold: number) => void
  /** Alias for onThresholdCommit. */
  onCommit?: (threshold: number) => void
  loading?: boolean
  error?: string
  onRetry?: () => void
  disabled?: boolean
  readOnly?: boolean
  title?: string
  autoRunLabel?: string
  reviewLabel?: string
  rejectedLabel?: string
  /** Scores below this cutoff are rejected, even if they meet the auto-run threshold. */
  rejectAt?: number
  /** Pass false to hide presets, or supply a custom list. Defaults to Strict, Balanced and Aggressive. */
  presets?: boolean | readonly ConfidenceGatePreset[]
  showInput?: boolean
  showHistogram?: boolean
  scale?: "unit" | "percent"
  messages?: Partial<ConfidenceGateMessages>
  className?: string
}

function emit(
  next: number,
  onThresholdChange?: (threshold: number) => void,
  onChange?: (threshold: number) => void,
) {
  onThresholdChange?.(next)
  onChange?.(next)
}

function commit(
  next: number,
  onThresholdCommit?: (threshold: number) => void,
  onCommit?: (threshold: number) => void,
) {
  onThresholdCommit?.(next)
  onCommit?.(next)
}

function displayValue(value: number, scale: "unit" | "percent", step: number) {
  const decimals = decimalsForStep(step)
  const percent = scale === "percent"
  const shown = percent ? value * 100 : value
  const digits = percent ? Math.max(0, decimals - 2) : Math.max(2, decimals)
  return digits <= 15 ? shown.toFixed(digits) : String(shown)
}

function parseDraft(raw: string, scale: "unit" | "percent") {
  const trimmed = raw.trim().replace(/%$/, "")
  if (!trimmed) return Number.NaN
  const numeric = Number(trimmed)
  if (!Number.isFinite(numeric)) return Number.NaN
  return scale === "percent" ? numeric / 100 : numeric
}

function markerName(decision: PreparedDecision, messages: ConfidenceGateMessages) {
  return (
    decision.label +
    ", " +
    messages.score +
    " " +
    formatUnit(decision.score) +
    ", " +
    outcomeLabel(decision, messages) +
    ", " +
    zoneLabel(decision.zone, messages)
  )
}

export function ConfidenceGate({
  decisions,
  threshold,
  defaultThreshold = 0.75,
  step,
  onThresholdChange,
  onThresholdCommit,
  onChange,
  onCommit,
  loading = false,
  error,
  onRetry,
  disabled = false,
  readOnly = false,
  title,
  autoRunLabel,
  reviewLabel,
  rejectedLabel,
  rejectAt,
  presets = true,
  showInput = true,
  showHistogram = true,
  scale = "unit",
  messages,
  className,
}: ConfidenceGateProps) {
  const id = useId()
  const { locale } = useLimoLocale()
  const copy = { ...confidenceGateMessages[locale], ...messages }
  const heading = title ?? copy.title
  const autoLabel = autoRunLabel ?? copy.autoRun
  const reviewZone = reviewLabel ?? copy.humanReview
  const rejectZone = rejectedLabel ?? copy.rejected
  const safeStep = normalizeStep(step)
  const partialStep = !Number.isInteger(1 / safeStep)
  const rejectCutoff = rejectAt == null || !Number.isFinite(rejectAt) ? undefined : clampUnit(rejectAt)
  const inert = disabled || loading
  const locked = inert || readOnly
  const controlled = threshold !== undefined
  const [local, setLocal] = useState(() => snapThreshold(defaultThreshold, safeStep))
  const current = snapThreshold(controlled ? threshold : local, safeStep)
  const [draft, setDraft] = useState(() => displayValue(current, scale, safeStep))
  const [selectedId, setSelectedId] = useState<string>()
  const [focusedId, setFocusedId] = useState<string>()
  const [live, setLive] = useState("")
  // A 10% gap keeps touch markers separated in 224px previews until layout is measurable.
  const [markerClearance, setMarkerClearance] = useState(0.1)
  const markerTrack = useRef<HTMLDivElement>(null)
  const draftDirty = useRef(false)
  const dragging = useRef(false)
  const latest = useRef(current)
  latest.current = current

  const prepared = useMemo(
    () => prepareDecisions(decisions, current, rejectCutoff, markerClearance),
    [decisions, current, rejectCutoff, markerClearance],
  )
  const firstMarkerId = prepared[0]?.id
  const summary = useMemo(() => summarizeDecisions(prepared), [prepared])
  const bins = useMemo(() => histogramBins(prepared), [prepared])
  const focused = prepared.find((decision) => decision.id === focusedId)
  const pinned = prepared.find((decision) => decision.id === selectedId)
  const selected = focused ?? pinned
  const previousCount = useRef(prepared.length)
  const maxLane = prepared.reduce((max, decision) => Math.max(max, decision.lane), 0)
  const presetList = presets === false ? [] : presets === true ? confidenceGatePresets[locale] : presets
  const thresholdValue = displayValue(current, "unit", safeStep)
  const autoShare = formatPercent(summary.autoShare)
  const labels = { ...copy, autoRun: autoLabel, humanReview: reviewZone, rejected: rejectZone }
  const rejectedCount = summary.rejectedCount
  const englishSummary = `${thresholdValue}, ${summary.autoCount} of ${summary.total} ${autoRunLabel ?? copy.autoRun.toLowerCase()} (${autoShare}), ${summary.reviewCount} ${reviewLabel ?? copy.humanReview.toLowerCase()}`
  const chineseSummary = `${thresholdValue}。共 ${summary.total} 项，${autoLabel} ${summary.autoCount} 项（${autoShare}），${reviewZone} ${summary.reviewCount} 项`
  const rejection = rejectCutoff == null
    ? ""
    : locale === "zh-CN"
      ? `，${rejectZone} ${rejectedCount} 项`
      : `, ${rejectedCount} ${rejectedLabel ?? copy.rejected.toLowerCase()}`
  const summaryText = (locale === "zh-CN" ? chineseSummary : englishSummary) + rejection

  useEffect(() => {
    const track = markerTrack.current
    const marker = track?.querySelector(".limo-confidence-marker")
    const view = track?.ownerDocument.defaultView
    if (!track || !marker || !view) return

    const measure = () => {
      const trackWidth = track.getBoundingClientRect().width
      const markerWidth = marker.getBoundingClientRect().width
      if (trackWidth > 0 && markerWidth > 0) {
        setMarkerClearance((markerWidth + 1) / trackWidth)
      }
    }

    measure()
    const Observer = view.ResizeObserver
    if (!Observer) {
      view.addEventListener("resize", measure)
      return () => view.removeEventListener("resize", measure)
    }
    const observer = new Observer(measure)
    observer.observe(track)
    observer.observe(marker, { box: "border-box" })
    return () => observer.disconnect()
  }, [firstMarkerId, loading])

  useEffect(() => {
    draftDirty.current = false
    setDraft(displayValue(current, scale, safeStep))
  }, [current, scale, safeStep])

  useEffect(() => {
    if (focusedId && !focused) setFocusedId(undefined)
    if (selectedId && !pinned) setSelectedId(undefined)
  }, [focused, focusedId, pinned, selectedId])

  useEffect(() => {
    const added = prepared.length - previousCount.current
    previousCount.current = prepared.length
    if (added > 0) {
      const punctuation = locale === "zh-CN" ? "。" : ". "
      setLive(added + " " + copy.newDecisions + punctuation + summaryText)
    }
  }, [copy.newDecisions, locale, prepared.length, summaryText])

  useEffect(() => {
    const timer = window.setTimeout(() => setLive(summaryText), 280)
    return () => window.clearTimeout(timer)
  }, [summaryText])

  function apply(next: number, commitNow = false) {
    if (locked) return latest.current
    const snapped = snapThreshold(next, safeStep, latest.current)
    latest.current = snapped
    if (!controlled) setLocal(snapped)
    if (snapped !== current) emit(snapped, onThresholdChange, onChange)
    if (commitNow) commit(snapped, onThresholdCommit, onCommit)
    return snapped
  }

  function finishCommit() {
    dragging.current = false
    if (locked) return
    commit(latest.current, onThresholdCommit, onCommit)
    setLive(summaryText)
  }

  function onRangeKey(event: KeyboardEvent<HTMLInputElement>) {
    if (inert) return
    const key = event.key
    let next: number | undefined
    if (key === "Home") next = 0
    else if (key === "End") next = 1
    else if (key === "PageUp") next = current + 0.1
    else if (key === "PageDown") next = current - 0.1
    else if (key === "ArrowRight" || key === "ArrowUp" || key === "ArrowLeft" || key === "ArrowDown") {
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
      const increase =
        key === "ArrowUp" || key === "ArrowRight" ? !rtl || key === "ArrowUp" : rtl && key === "ArrowLeft"
      const delta = event.shiftKey ? Math.max(0.05, safeStep) : safeStep
      next = !increase && current === 1 && partialStep && delta === safeStep
        ? Math.floor(1 / safeStep) * safeStep
        : current + (increase ? delta : -delta)
    }
    if (next == null) return
    event.preventDefault()
    if (readOnly) return
    apply(next)
  }

  function commitDraft() {
    if (!draftDirty.current) return
    draftDirty.current = false
    const next = snapThreshold(parseDraft(draft, scale), safeStep, current)
    if (!locked && next !== current) apply(next, true)
    setDraft(displayValue(controlled || locked ? current : next, scale, safeStep))
  }

  const autoCutoff = Math.max(current, rejectCutoff ?? 0)
  const plotStyle = {
    "--limo-confidence-threshold": current,
    "--limo-confidence-lanes": maxLane + 1,
  } as CSSProperties

  return (
    <section
      className={clsx("limo-confidence-gate", className)}
      aria-labelledby={id + "-title"}
      aria-busy={loading || undefined}
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      data-loading={loading || undefined}
      data-empty={!loading && prepared.length === 0 ? "" : undefined}
    >
      <AdaptiveHeight contentClassName="limo-confidence-layout">
        <div className="limo-confidence-heading">
          <h2 id={id + "-title"}>{heading}</h2>
          <p className="limo-confidence-readout">
            <span>{copy.thresholdValue}</span>
            <strong>
              {displayValue(current, scale, safeStep)}
              {scale === "percent" ? "%" : ""}
            </strong>
          </p>
        </div>

        {error && (
          <Alert tone="danger" title={error}>
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry} disabled={disabled}>
                {copy.retry}
              </Button>
            )}
          </Alert>
        )}

        {presetList.length > 0 && (
          <div className="limo-confidence-presets" role="group" aria-label={copy.presets}>
            {presetList.map((preset) => {
              const value = snapThreshold(preset.threshold, safeStep)
              return (
                <Button
                  key={preset.id ?? preset.label}
                  variant={value === current ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={value === current}
                  disabled={locked}
                  onClick={() => apply(value, true)}
                >
                  {preset.label}
                </Button>
              )
            })}
          </div>
        )}

        {showInput && (
          <div className="limo-confidence-numeric">
            <Button
              variant="secondary"
              size="sm"
              aria-label={copy.decrease}
              disabled={locked || current <= 0}
              onClick={() => apply(current === 1 && partialStep
                ? Math.floor(1 / safeStep) * safeStep
                : current - safeStep, true)}
            >
              −
            </Button>
            <label className="limo-confidence-numeric-field" htmlFor={id + "-value"}>
              <span className="limo-visually-hidden">{copy.numeric}</span>
              <Input
                id={id + "-value"}
                inputMode="decimal"
                value={draft}
                disabled={locked}
                aria-label={copy.numeric}
                onChange={(event) => {
                  draftDirty.current = true
                  setDraft(event.currentTarget.value)
                }}
                onBlur={commitDraft}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229) return
                  event.preventDefault()
                  commitDraft()
                }}
              />
            </label>
            <Button
              variant="secondary"
              size="sm"
              aria-label={copy.increase}
              disabled={locked || current >= 1}
              onClick={() => apply(current + safeStep, true)}
            >
              +
            </Button>
          </div>
        )}

        <div className="limo-confidence-zones" aria-hidden="true">
          {rejectCutoff != null && rejectCutoff > 0 && <span>{rejectZone}</span>}
          <span>{reviewZone}</span>
          <span>{autoLabel}</span>
        </div>

        {loading ? (
          <div className="limo-confidence-plot" role="status" aria-label={copy.loading}>
            <Skeleton style={{ height: "5.5rem" }} />
          </div>
        ) : (
          <div className="limo-confidence-plot" style={plotStyle}>
            <div className="limo-confidence-bands" aria-hidden="true">
              {rejectCutoff != null && rejectCutoff > 0 && (
                <span data-zone="rejected" style={{ flexGrow: rejectCutoff }} />
              )}
              <span
                data-zone="review"
                style={{ flexGrow: autoCutoff - (rejectCutoff ?? 0) }}
              />
              <span data-zone="auto" style={{ flexGrow: 1 - autoCutoff }} />
            </div>
            {showHistogram && prepared.length > 0 && (
              <div className="limo-confidence-histogram" aria-hidden="true">
                {bins.map((height, index) => (
                  <span key={index} style={{ height: height * 100 + "%" }} />
                ))}
              </div>
            )}
            <div className="limo-confidence-markers" ref={markerTrack}>
              {prepared.map((decision) => (
                <button
                  key={decision.id}
                  type="button"
                  className="limo-confidence-marker"
                  data-zone={decision.zone}
                  data-outcome={
                    decision.correct === true
                      ? "correct"
                      : decision.correct === false
                        ? "incorrect"
                        : "unlabeled"
                  }
                  aria-label={markerName(decision, labels)}
                  aria-pressed={selectedId === decision.id}
                  style={
                    {
                      insetInlineStart: decision.score * 100 + "%",
                      "--limo-confidence-lane": decision.lane,
                    } as CSSProperties
                  }
                  onFocus={() => setFocusedId(decision.id)}
                  onBlur={() => setFocusedId(undefined)}
                  onClick={() => {
                    setFocusedId(undefined)
                    setSelectedId((prior) => (prior === decision.id ? undefined : decision.id))
                  }}
                />
              ))}
            </div>
            <span className="limo-confidence-handle" aria-hidden="true" />
            <input
              className="limo-confidence-range"
              type="range"
              min={0}
              max={1}
              step={partialStep ? "any" : safeStep}
              value={current}
              disabled={inert}
              readOnly={readOnly}
              aria-label={copy.threshold}
              aria-valuemin={0}
              aria-valuemax={1}
              aria-valuenow={current}
              aria-valuetext={summaryText}
              aria-readonly={readOnly || undefined}
              onChange={(event) => apply(event.currentTarget.valueAsNumber)}
              onPointerDown={() => {
                dragging.current = true
              }}
              onPointerUp={finishCommit}
              onPointerCancel={finishCommit}
              onKeyDown={onRangeKey}
              onKeyUp={(event) => {
                if (
                  event.key.startsWith("Arrow") ||
                  event.key === "Home" ||
                  event.key === "End" ||
                  event.key === "PageUp" ||
                  event.key === "PageDown"
                ) {
                  finishCommit()
                }
              }}
              onBlur={() => {
                if (dragging.current) finishCommit()
              }}
            />
            <div className="limo-confidence-scale" aria-hidden="true">
              <span>{scale === "percent" ? "0%" : "0.00"}</span>
              <span>{scale === "percent" ? "100%" : "1.00"}</span>
            </div>
          </div>
        )}

        {!loading && prepared.length > 0 && (
          <ul className="limo-confidence-legend" aria-label={copy.legend}>
            <li data-outcome="correct">{copy.correct}</li>
            <li data-outcome="incorrect">{copy.incorrect}</li>
            <li data-outcome="unlabeled">{copy.unlabeled}</li>
          </ul>
        )}

        {loading ? (
          <div className="limo-confidence-metrics" aria-hidden="true">
            <Skeleton />
            <Skeleton />
            <Skeleton />
          </div>
        ) : (
          <dl className="limo-confidence-metrics">
            <div>
              <dt>{copy.autoRunShare}</dt>
              <dd>
                {summary.autoCount}
                <small>
                  {" "}
                  / {summary.total} · {formatPercent(summary.autoShare)}
                </small>
              </dd>
            </div>
            <div>
              <dt>{copy.humanReview}</dt>
              <dd>
                {summary.reviewCount}
                <small>
                  {" "}
                  / {summary.total} · {formatPercent(summary.reviewShare)}
                </small>
              </dd>
            </div>
            {rejectCutoff != null && (
              <div>
                <dt>{copy.rejected}</dt>
                <dd>
                  {summary.rejectedCount}
                  <small>
                    {" "}
                    / {summary.total} · {formatPercent(summary.rejectedShare)}
                  </small>
                </dd>
              </div>
            )}
            <div>
              <dt>{copy.autoAccuracy}</dt>
              <dd>
                {summary.autoAccuracy == null ? copy.noAccuracy : formatPercent(summary.autoAccuracy)}
              </dd>
            </div>
            <div>
              <dt>{copy.mistakesCaught}</dt>
              <dd>{summary.mistakesCaught}</dd>
            </div>
            <div>
              <dt>{copy.reviewLoad}</dt>
              <dd>{formatPercent(summary.reviewShare)}</dd>
            </div>
          </dl>
        )}

        {!loading && prepared.length === 0 && (
          <EmptyState title={copy.empty} description={copy.emptyDescription} headingLevel={3} />
        )}

        <AdaptiveHeight>
          {selected ? (
            <div className="limo-confidence-detail" role="status" aria-label={copy.selected}>
              <strong>{selected.label}</strong>
              <span>
                {copy.score} {formatUnit(selected.score)}
              </span>
              <Badge
                tone={
                  selected.correct === true ? "success" : selected.correct === false ? "danger" : "neutral"
                }
              >
                {outcomeLabel(selected, copy)}
              </Badge>
              <Badge
                tone={
                  selected.zone === "auto" ? "success" : selected.zone === "rejected" ? "danger" : "warning"
                }
              >
                {selected.zone === "auto"
                  ? autoLabel
                  : selected.zone === "rejected"
                    ? rejectZone
                    : reviewZone}
              </Badge>
              {selected.meta && <p>{selected.meta}</p>}
            </div>
          ) : (
            !loading && prepared.length > 0 && <p className="limo-confidence-hint">{copy.inspectHint}</p>
          )}
        </AdaptiveHeight>
      </AdaptiveHeight>
      <LiveRegion visuallyHidden>{live}</LiveRegion>
    </section>
  )
}
