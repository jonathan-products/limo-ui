"use client"

import { clsx } from "clsx"
import { Component, createRef, type ComponentPropsWithoutRef } from "react"

export interface ReorderListProps extends ComponentPropsWithoutRef<"ol"> {
  items: readonly { id: string }[]
  motion?: boolean
}

type Position = { x: number; y: number }
type Snapshot = { positions: Map<Element, Position>; focused?: HTMLElement }

function sameItems(previous: ReorderListProps["items"], current: ReorderListProps["items"]) {
  if (previous === current) return true
  if (previous.length !== current.length) return false
  const ids = new Set(previous.map(({ id }) => id))
  return current.every(({ id }) => ids.delete(id))
}

function reordered(previous: ReorderListProps["items"], current: ReorderListProps["items"]) {
  return (
    previous !== current &&
    previous.length === current.length &&
    previous.some(({ id }, index) => id !== current[index].id) &&
    sameItems(previous, current)
  )
}

function positions(list: HTMLOListElement) {
  const origin = list.getBoundingClientRect()
  return new Map(
    Array.from(list.children, (row): [Element, Position] => {
      const { left, top } = row.getBoundingClientRect()
      return [row, { x: left - origin.left, y: top - origin.top }]
    }),
  )
}

// React calls this list's snapshot before moving any children, even for a delayed host update.
export class ReorderList extends Component<ReorderListProps> {
  private list = createRef<HTMLOListElement>()
  private moves = new Map<Element, Animation>()
  private reducedMotion?: MediaQueryList

  componentDidMount() {
    this.reducedMotion = this.list.current?.ownerDocument.defaultView?.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    )
    if (this.reducedMotion?.addEventListener) {
      this.reducedMotion.addEventListener("change", this.motionPreferenceChanged)
    } else {
      this.reducedMotion?.addListener?.(this.motionPreferenceChanged)
    }
  }

  componentWillUnmount() {
    if (this.reducedMotion?.removeEventListener) {
      this.reducedMotion.removeEventListener("change", this.motionPreferenceChanged)
    } else {
      this.reducedMotion?.removeListener?.(this.motionPreferenceChanged)
    }
    this.cancelMoves()
  }

  getSnapshotBeforeUpdate(previous: ReorderListProps): Snapshot | null {
    const list = this.list.current
    if (
      !list ||
      previous.motion === false ||
      this.props.motion === false ||
      !reordered(previous.items, this.props.items)
    )
      return null
    const active = list.ownerDocument.activeElement
    const focused = active instanceof HTMLElement && list.contains(active) ? active : undefined
    return { positions: positions(list), focused }
  }

  componentDidUpdate(previous: ReorderListProps, _: unknown, snapshot: Snapshot | null) {
    const list = this.list.current
    if (!list) return
    if (this.props.motion === false) {
      this.cancelMoves()
      return
    }
    if (!snapshot) {
      // Old offsets belong to the previous set of rows, including the offsets on survivors.
      if (this.moves.size && !sameItems(previous.items, this.props.items)) this.cancelMoves()
      return
    }

    if (
      list.ownerDocument.activeElement === list.ownerDocument.body &&
      list.contains(snapshot.focused ?? null)
    ) {
      snapshot.focused?.focus({ preventScroll: true })
    }

    this.cancelMoves()
    const view = list.ownerDocument.defaultView
    if (!view || this.reducedMotion?.matches) return
    const timing = view.getComputedStyle(list)
    const duration = Number.parseFloat(timing.animationDuration) * 1000
    if (!Number.isFinite(duration) || duration <= 0) return
    let easing = timing.animationTimingFunction

    for (const [row, end] of positions(list)) {
      const start = snapshot.positions.get(row)
      if (!start || typeof row.animate !== "function") continue
      const x = start.x - end.x
      const y = start.y - end.y
      if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue
      const motion = row.animate([{ translate: x + "px " + y + "px" }, { translate: "0px 0px" }], {
        duration,
      })
      if (easing) {
        try {
          motion.effect?.updateTiming({ easing })
        } catch {
          // CSS can specify a list of easings. Keep the default for this move if WAAPI rejects it.
          easing = ""
        }
      }
      this.moves.set(row, motion)
      motion.onfinish = () => {
        if (this.moves.get(row) === motion) this.moves.delete(row)
      }
    }
  }

  private cancelMoves() {
    for (const motion of this.moves.values()) motion.cancel()
    this.moves.clear()
  }

  private motionPreferenceChanged = (event: MediaQueryListEvent) => {
    if (event.matches) this.cancelMoves()
  }

  render() {
    const { items, motion, className, ...props } = this.props
    return <ol {...props} className={clsx("limo-reorder-list", className)} ref={this.list} />
  }
}
