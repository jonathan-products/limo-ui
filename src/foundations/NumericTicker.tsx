"use client"

import { clsx } from "clsx"
import { Component, createRef, type ComponentPropsWithoutRef } from "react"

export interface NumericTickerProps extends Omit<ComponentPropsWithoutRef<"span">, "children"> {
  value: number
  format?: (value: number) => string
}

type TextProps = Omit<NumericTickerProps, "format"> & { text: string }
type Frame = { y: number; opacity: number }
type Layer = { text: string; frame: Frame; width: number; height: number }
type RollSnapshot = { outgoing: Layer; incoming?: Frame }

function sample(element: HTMLElement, text: string): Layer {
  const view = element.ownerDocument.defaultView!
  const style = view.getComputedStyle(element)
  const content = element.ownerDocument.createRange()
  content.selectNodeContents(element)
  return {
    text,
    frame: {
      y: style.transform === "none" ? 0 : new view.DOMMatrixReadOnly(style.transform).m42,
      opacity: Number(style.opacity),
    },
    width: content.getBoundingClientRect().width,
    height: element.getBoundingClientRect().height,
  }
}

function keyframe({ y, opacity }: Frame): Keyframe {
  return { transform: `translateY(${y}px)`, opacity }
}

class TickerText extends Component<TextProps> {
  private current = createRef<HTMLSpanElement>()
  private outgoing = createRef<HTMLSpanElement>()
  private media?: MediaQueryList
  private entering?: Animation
  private leaving?: Animation

  componentDidMount() {
    const view = this.current.current?.ownerDocument.defaultView
    this.media = view?.matchMedia?.("(prefers-reduced-motion: reduce)")
    this.media?.addEventListener?.("change", this.preferenceChanged)
  }

  componentWillUnmount() {
    this.media?.removeEventListener?.("change", this.preferenceChanged)
    this.stopRoll()
  }

  getSnapshotBeforeUpdate(previous: TextProps): RollSnapshot | null {
    const current = this.current.current
    const outgoing = this.outgoing.current
    if (
      !current ||
      !outgoing ||
      !current.ownerDocument.defaultView?.DOMMatrixReadOnly ||
      this.media?.matches ||
      previous.text === this.props.text ||
      previous.value === this.props.value ||
      !Number.isFinite(previous.value) ||
      !Number.isFinite(this.props.value)
    )
      return null
    const latest = sample(current, previous.text)
    if (!this.leaving || !outgoing.textContent) return { outgoing: latest }

    const past = sample(outgoing, outgoing.textContent)
    if (past.text === this.props.text) return { outgoing: latest, incoming: past.frame }
    // Retarget from the most visible layer when another value arrives mid-roll.
    return { outgoing: past.frame.opacity > latest.frame.opacity ? past : latest }
  }

  componentDidUpdate(previous: TextProps, _: unknown, snapshot: RollSnapshot | null) {
    if (previous.text === this.props.text) return
    this.stopRoll()
    const current = this.current.current
    const outgoing = this.outgoing.current
    if (!snapshot || !current || !outgoing || typeof current.animate !== "function") return

    const view = current.ownerDocument.defaultView!
    const style = view.getComputedStyle(current)
    const duration = Number.parseFloat(style.animationDuration) * 1000
    const { width, height } = current.getBoundingClientRect()
    if (!Number.isFinite(duration) || duration <= 0 || height <= 0) return
    // Let the new value own the layout. A larger outgoing line would wrap or clip in this viewport.
    if (snapshot.outgoing.width - width > 0.5 || snapshot.outgoing.height - height > 0.5) return
    const distance = this.props.value > previous.value ? -height : height
    const timing = { duration, easing: style.animationTimingFunction, fill: "backwards" as const }

    outgoing.textContent = snapshot.outgoing.text
    try {
      this.entering = current.animate(
        [keyframe(snapshot.incoming ?? { y: -distance, opacity: 0 }), keyframe({ y: 0, opacity: 1 })],
        timing,
      )
      this.leaving = outgoing.animate(
        [keyframe(snapshot.outgoing.frame), keyframe({ y: distance, opacity: 0 })],
        timing,
      )
      const leaving = this.leaving
      leaving.onfinish = () => {
        if (this.leaving === leaving) this.stopRoll()
      }
    } catch {
      // Custom styles can resolve to CSS animation lists that are incompatible with WAAPI timing.
      this.stopRoll()
    }
  }

  private stopRoll() {
    this.entering?.cancel()
    this.leaving?.cancel()
    this.entering = undefined
    this.leaving = undefined
    if (this.outgoing.current) this.outgoing.current.textContent = ""
  }

  private preferenceChanged = (event: MediaQueryListEvent) => {
    if (event.matches) this.stopRoll()
  }

  render() {
    const { text, value: _, className, ...props } = this.props
    return (
      <span {...props} className={clsx("limo-numeric-ticker", className)}>
        <span className="limo-ticker-viewport">
          <span className="limo-ticker-value" ref={this.current}>
            {text}
          </span>
          <span className="limo-ticker-outgoing" aria-hidden="true" ref={this.outgoing} />
        </span>
      </span>
    )
  }
}

export function NumericTicker({ value, format, ...props }: NumericTickerProps) {
  const text = format ? format(value) : Number.isFinite(value) ? String(value) : "—"
  return <TickerText {...props} value={value} text={text} />
}
