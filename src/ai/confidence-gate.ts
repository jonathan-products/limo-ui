export interface ConfidenceDecision {
  id: string
  label: string
  /** Model confidence from 0 through 1. Values outside the range are clamped. */
  score: number
  /** Ground-truth outcome when a label is known. */
  correct?: boolean
  meta?: string
}

export interface ConfidenceGatePreset {
  id?: string
  label: string
  threshold: number
}

export interface ConfidenceGateMessages {
  title: string
  threshold: string
  thresholdValue: string
  autoRun: string
  humanReview: string
  rejected: string
  autoRunShare: string
  autoAccuracy: string
  mistakesCaught: string
  reviewLoad: string
  empty: string
  emptyDescription: string
  loading: string
  retry: string
  inspectHint: string
  legend: string
  selected: string
  unlabeled: string
  correct: string
  incorrect: string
  score: string
  presets: string
  numeric: string
  decrease: string
  increase: string
  decisions: string
  newDecisions: string
  noAccuracy: string
}

export const defaultConfidenceGateMessages: ConfidenceGateMessages = {
  title: "Confidence gate",
  threshold: "Confidence threshold",
  thresholdValue: "Threshold",
  autoRun: "Auto-run",
  humanReview: "Human review",
  rejected: "Rejected",
  autoRunShare: "Auto-run",
  autoAccuracy: "Auto accuracy",
  mistakesCaught: "Caught by review",
  reviewLoad: "Review load",
  empty: "No scored decisions",
  emptyDescription: "Add recent decisions to see how the threshold splits auto-run from review.",
  loading: "Loading decisions",
  retry: "Retry",
  inspectHint: "Select a decision to inspect its score and outcome.",
  legend: "Decision outcomes",
  selected: "Selected decision",
  unlabeled: "Unlabeled",
  correct: "Correct",
  incorrect: "Incorrect",
  score: "Score",
  presets: "Threshold presets",
  numeric: "Threshold value",
  decrease: "Decrease threshold",
  increase: "Increase threshold",
  decisions: "decisions",
  newDecisions: "new decisions",
  noAccuracy: "—",
}

export const defaultConfidenceGatePresets: readonly ConfidenceGatePreset[] = [
  { id: "strict", label: "Strict", threshold: 0.9 },
  { id: "balanced", label: "Balanced", threshold: 0.75 },
  { id: "aggressive", label: "Aggressive", threshold: 0.55 },
]

export type ConfidenceZone = "rejected" | "review" | "auto"

export interface PreparedDecision extends ConfidenceDecision {
  score: number
  zone: ConfidenceZone
  lane: number
}

export interface ConfidenceSummary {
  total: number
  autoCount: number
  reviewCount: number
  rejectedCount: number
  autoShare: number
  reviewShare: number
  rejectedShare: number
  labeledAuto: number
  autoAccuracy: number | null
  mistakesCaught: number
  labeledMistakes: number
}

const SCORE_EPSILON = 1e-9

export function clampUnit(value: number, fallback = 0) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback
}

export function decimalsForStep(step: number) {
  const text = String(step)
  const index = text.indexOf(".")
  return index === -1 ? 0 : Math.min(6, text.length - index - 1)
}

export function normalizeStep(step: number | undefined) {
  return Number.isFinite(step) && (step as number) > 0 ? Math.min(1, step as number) : 0.01
}

export function snapThreshold(value: number, step: number, fallback = 0.75) {
  const safeStep = normalizeStep(step)
  const clamped = clampUnit(value, fallback)
  const snapped = Math.round(clamped / safeStep) * safeStep
  return Number(clampUnit(snapped, fallback).toFixed(decimalsForStep(safeStep)))
}

export function zoneFor(score: number, threshold: number, rejectAt?: number): ConfidenceZone {
  if (rejectAt != null && score < rejectAt - SCORE_EPSILON) return "rejected"
  return score + SCORE_EPSILON >= threshold ? "auto" : "review"
}

export function prepareDecisions(
  decisions: readonly ConfidenceDecision[],
  threshold: number,
  rejectAt?: number,
): PreparedDecision[] {
  const prepared = decisions.flatMap((decision) => {
    if (!decision.id) return []
    const score = clampUnit(decision.score, Number.NaN)
    if (!Number.isFinite(score)) return []
    return [
      {
        ...decision,
        score,
        zone: zoneFor(score, threshold, rejectAt),
        lane: 0,
      },
    ]
  })
  const ordered = [...prepared].sort((a, b) => a.score - b.score || a.id.localeCompare(b.id))
  const lanes: number[] = []
  for (const item of ordered) {
    let lane = 0
    while (lanes[lane] != null && item.score - lanes[lane] < 0.034) lane += 1
    lanes[lane] = item.score
    item.lane = Math.min(lane, 4)
  }
  return prepared
}

export function summarizeDecisions(decisions: readonly PreparedDecision[]): ConfidenceSummary {
  const total = decisions.length
  let autoCount = 0
  let reviewCount = 0
  let rejectedCount = 0
  let labeledAuto = 0
  let correctAuto = 0
  let mistakesCaught = 0
  let labeledMistakes = 0
  for (const decision of decisions) {
    if (decision.zone === "auto") autoCount += 1
    else if (decision.zone === "rejected") rejectedCount += 1
    else reviewCount += 1
    if (decision.correct == null) continue
    if (decision.zone === "auto") {
      labeledAuto += 1
      if (decision.correct) correctAuto += 1
    } else if (!decision.correct) {
      labeledMistakes += 1
      mistakesCaught += 1
    }
  }
  return {
    total,
    autoCount,
    reviewCount,
    rejectedCount,
    autoShare: total ? autoCount / total : 0,
    reviewShare: total ? reviewCount / total : 0,
    rejectedShare: total ? rejectedCount / total : 0,
    labeledAuto,
    autoAccuracy: labeledAuto ? correctAuto / labeledAuto : null,
    mistakesCaught,
    labeledMistakes,
  }
}

export function histogramBins(decisions: readonly PreparedDecision[], bins = 20) {
  const counts = Array.from({ length: bins }, () => 0)
  for (const decision of decisions) {
    const index = Math.min(bins - 1, Math.floor(decision.score * bins))
    counts[index] += 1
  }
  const peak = Math.max(1, ...counts)
  return counts.map((count) => count / peak)
}

export function formatUnit(value: number, digits = 2) {
  return clampUnit(value).toFixed(digits)
}

export function formatPercent(value: number) {
  if (!Number.isFinite(value)) return "—"
  return Math.round(value * 100) + "%"
}

export function outcomeLabel(
  decision: Pick<ConfidenceDecision, "correct">,
  messages: ConfidenceGateMessages,
) {
  if (decision.correct === true) return messages.correct
  if (decision.correct === false) return messages.incorrect
  return messages.unlabeled
}

export function zoneLabel(zone: ConfidenceZone, messages: ConfidenceGateMessages) {
  if (zone === "auto") return messages.autoRun
  if (zone === "rejected") return messages.rejected
  return messages.humanReview
}
