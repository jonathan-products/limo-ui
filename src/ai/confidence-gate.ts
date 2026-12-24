import type { LimoLocale } from "../locale.js"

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

const chineseMessages: ConfidenceGateMessages = {
  title: "置信度分流",
  threshold: "置信度阈值",
  thresholdValue: "阈值",
  autoRun: "自动运行",
  humanReview: "人工复核",
  rejected: "拒绝",
  autoRunShare: "自动运行",
  autoAccuracy: "自动运行准确率",
  mistakesCaught: "复核发现的错误",
  reviewLoad: "复核工作量",
  empty: "暂无已评分的判定",
  emptyDescription: "添加最近的判定，查看当前阈值如何区分自动运行和人工复核。",
  loading: "正在加载判定",
  retry: "重试",
  inspectHint: "选择一项判定，查看其分数和结果。",
  legend: "判定结果",
  selected: "所选判定",
  unlabeled: "未标记",
  correct: "正确",
  incorrect: "错误",
  score: "分数",
  presets: "阈值预设",
  numeric: "阈值数值",
  decrease: "降低阈值",
  increase: "提高阈值",
  decisions: "判定",
  newDecisions: "项新增判定",
  noAccuracy: "—",
}

export const confidenceGateMessages = {
  en: defaultConfidenceGateMessages,
  "zh-CN": chineseMessages,
} satisfies Record<LimoLocale, ConfidenceGateMessages>

export const defaultConfidenceGatePresets: readonly ConfidenceGatePreset[] = [
  { id: "strict", label: "Strict", threshold: 0.9 },
  { id: "balanced", label: "Balanced", threshold: 0.75 },
  { id: "aggressive", label: "Aggressive", threshold: 0.55 },
]

export const confidenceGatePresets = {
  en: defaultConfidenceGatePresets,
  "zh-CN": [
    { id: "strict", label: "严格", threshold: 0.9 },
    { id: "balanced", label: "均衡", threshold: 0.75 },
    { id: "aggressive", label: "宽松", threshold: 0.55 },
  ],
} satisfies Record<LimoLocale, readonly ConfidenceGatePreset[]>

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

export function clampUnit(value: number, fallback = 0) {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback
}

export function decimalsForStep(step: number) {
  const [coefficient, exponent = "0"] = String(step).split("e")
  const fraction = coefficient.split(".")[1]?.length ?? 0
  return Math.min(100, Math.max(0, fraction - Number(exponent)))
}

export function normalizeStep(step: number | undefined) {
  return Number.isFinite(step) && (step as number) > 0 ? Math.min(1, step as number) : 0.01
}

export function snapThreshold(value: number, step: number, fallback = 0.75) {
  const safeStep = normalizeStep(step)
  const clamped = clampUnit(value, fallback)
  const index = clamped / safeStep
  if (clamped === 0 || clamped === 1 || index > Number.MAX_SAFE_INTEGER) return clamped
  const snapped = Math.round(index) * safeStep
  if (1 - clamped < Math.abs(snapped - clamped)) return 1
  return Number(clampUnit(snapped, fallback).toFixed(decimalsForStep(safeStep)))
}

export function zoneFor(score: number, threshold: number, rejectAt?: number): ConfidenceZone {
  if (rejectAt != null && score < rejectAt) return "rejected"
  return score >= threshold ? "auto" : "review"
}

export function prepareDecisions(
  decisions: readonly ConfidenceDecision[],
  threshold: number,
  rejectAt?: number,
  markerClearance = 0.034,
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
      },
    ]
  })
  const order = prepared.map((_, index) => index).sort((left, right) => {
    const a = prepared[left]
    const b = prepared[right]
    return a.score - b.score || a.id.localeCompare(b.id)
  })
  const lanes: number[] = []
  const minimumGap = Math.max(0.034, markerClearance)
  let oldest = 0
  let nextLane = 0
  for (const index of order) {
    const prior = order[oldest]
    // A lane is reusable once its previous marker lies clear of the current score.
    if (prepared[index].score - prepared[prior].score >= minimumGap) {
      lanes[index] = lanes[prior]
      oldest += 1
    } else {
      lanes[index] = nextLane
      nextLane += 1
    }
  }
  return prepared.map((decision, index) => ({ ...decision, lane: lanes[index] }))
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
    }
    if (!decision.correct) {
      labeledMistakes += 1
      if (decision.zone === "review") mistakesCaught += 1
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
