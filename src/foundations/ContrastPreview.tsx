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

const levels = [
  { label: "AA normal text", minimum: 4.5 },
  { label: "AA large text", minimum: 3 },
]

export function ContrastPreview({
  foreground,
  background,
  label = "Text contrast",
  className,
}: ContrastPreviewProps) {
  const ink = hexColor(foreground?.trim())
  const surface = hexColor(background?.trim())
  const pair = ink && surface ? { ink, surface } : undefined
  const ratio = pair ? contrastRatio(pair.ink, pair.surface) : undefined

  // Truncate the display so a value below the threshold never looks like it meets it.
  const ratioText = ratio === undefined ? "—" : (Math.floor(ratio * 100) / 100).toFixed(2) + ":1"

  return (
    <section aria-label={label} className={clsx("limo-contrast-preview", className)}>
      <div
        className="limo-contrast-preview-sample"
        aria-hidden="true"
        style={pair && { color: pair.ink, backgroundColor: pair.surface }}
      >
        <span>Project overview</span>
        <span>Ready for review</span>
      </div>
      <div className="limo-contrast-preview-result" role="status">
        <div className="limo-contrast-preview-heading">
          <span>Contrast ratio</span>
          <strong dir="ltr">{ratioText}</strong>
        </div>
        <p className="limo-contrast-preview-pair">
          {pair ? (
            <>
              Foreground <bdi dir="ltr">{pair.ink}</bdi> on background <bdi dir="ltr">{pair.surface}</bdi>
            </>
          ) : (
            "Use two opaque hex colors."
          )}
        </p>
        <dl className="limo-contrast-preview-levels">
          {levels.map(({ label, minimum }) => {
            const tone = ratio === undefined ? undefined : ratio >= minimum ? "pass" : "fail"
            return (
              <div key={label}>
                <dt>
                  {label} <small>{minimum}:1 min</small>
                </dt>
                <dd data-result={tone}>{tone === "pass" ? "Pass" : tone === "fail" ? "Fail" : "—"}</dd>
              </div>
            )
          })}
        </dl>
        {pair && (
          <p className="limo-contrast-preview-forced">
            Sample uses system colors. Results use the hex pair.
          </p>
        )}
      </div>
    </section>
  )
}
