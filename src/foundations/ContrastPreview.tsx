"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"
import { clsx } from "clsx"
import { hexColor } from "./hex-color.js"

export interface ContrastPreviewProps {
  /** Opaque sRGB color in #rgb or #rrggbb form. */
  foreground: string | null
  /** Opaque sRGB color in #rgb or #rrggbb form. */
  background: string | null
  /** Accessible name of the preview region. */
  label?: string
  className?: string
}

function linearChannel(hex: string) {
  const value = Number.parseInt(hex, 16) / 255
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string) {
  return (
    0.2126 * linearChannel(hex.slice(1, 3)) +
    0.7152 * linearChannel(hex.slice(3, 5)) +
    0.0722 * linearChannel(hex.slice(5, 7))
  )
}

function contrastRatio(ink: string, surface: string) {
  const text = luminance(ink)
  const background = luminance(surface)
  return (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05)
}

const en = {
  label: "Text contrast",
  project: "Project overview",
  ready: "Ready for review",
  ratio: "Contrast ratio",
  foreground: "Foreground",
  background: "on background",
  empty: "Use two opaque hex colors.",
  "AA normal text": "AA normal text",
  "AA large text": "AA large text",
  min: "min",
  pass: "Pass",
  fail: "Fail",
  forced: "Sample uses system colors. Results use the hex pair.",
}
const copy = {
  en,
  "zh-CN": {
    label: "文本对比度",
    project: "项目概览",
    ready: "准备审查",
    ratio: "对比度",
    foreground: "前景色",
    background: "背景色",
    empty: "请输入两个不透明的十六进制颜色。",
    "AA normal text": "AA 普通文本",
    "AA large text": "AA 大号文本",
    min: "最小值",
    pass: "通过",
    fail: "未通过",
    forced: "示例使用系统颜色，结果根据十六进制颜色对计算。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const levels = [
  { label: "AA normal text", minimum: 4.5 },
  { label: "AA large text", minimum: 3 },
] as const

export function ContrastPreview({ foreground, background, label, className }: ContrastPreviewProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const ink = hexColor(foreground?.trim())
  const surface = hexColor(background?.trim())
  const pair = ink && surface ? { ink, surface } : undefined
  const ratio = pair ? contrastRatio(pair.ink, pair.surface) : undefined

  // Truncate the display so a value below the threshold never looks like it meets it.
  const ratioText = ratio === undefined ? "—" : (Math.floor(ratio * 100) / 100).toFixed(2) + ":1"

  return (
    <section aria-label={label ?? m.label} className={clsx("limo-contrast-preview", className)}>
      <div
        className="limo-contrast-preview-sample"
        aria-hidden="true"
        style={pair && { color: pair.ink, backgroundColor: pair.surface }}
      >
        <span>{m.project}</span>
        <span>{m.ready}</span>
      </div>
      <div className="limo-contrast-preview-result" role="status">
        <div className="limo-contrast-preview-heading">
          <span>{m.ratio}</span>
          <strong dir="ltr">{ratioText}</strong>
        </div>
        <p className="limo-contrast-preview-pair">
          {pair ? (
            <>
              {m.foreground} <bdi dir="ltr">{pair.ink}</bdi> {m.background}{" "}
              <bdi dir="ltr">{pair.surface}</bdi>
            </>
          ) : (
            m.empty
          )}
        </p>
        <dl className="limo-contrast-preview-levels">
          {levels.map(({ label, minimum }) => {
            const tone = ratio === undefined ? undefined : ratio >= minimum ? "pass" : "fail"
            return (
              <div key={label}>
                <dt>
                  {m[label]}{" "}
                  <small>
                    {minimum}:1 {m.min}
                  </small>
                </dt>
                <dd data-result={tone}>{tone === "pass" ? m.pass : tone === "fail" ? m.fail : "—"}</dd>
              </div>
            )
          })}
        </dl>
        {pair && <p className="limo-contrast-preview-forced">{m.forced}</p>}
      </div>
    </section>
  )
}
