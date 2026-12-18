"use client"

import { clsx } from "clsx"
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type SyntheticEvent,
} from "react"
import { useFormReset } from "./form-reset.js"

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

export interface HueSliderProps {
  label: string
  /** Controlled hue in whole degrees from 0 through 360. */
  value?: number
  /** Starting hue and the value restored by a native form reset. */
  defaultValue?: number
  onValueChange?: (value: number) => void
  name?: string
  form?: string
  disabled?: boolean
  className?: string
}

function normalizeHue(value: number) {
  return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(360, value))) : 0
}

export function HueSlider({
  label,
  value,
  defaultValue = 0,
  onValueChange,
  name,
  form,
  disabled,
  className,
}: HueSliderProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  const initialHue = normalizeHue(defaultValue)
  const controlled = value !== undefined
  const [localHue, setLocalHue] = useState(initialHue)
  const [direction, setDirection] = useState<"ltr" | "rtl">()
  const hue = controlled ? normalizeHue(value) : localHue

  const syncHue = useCallback(() => {
    const control = input.current
    if (control) setLocalHue(control.valueAsNumber)
  }, [])

  // The uncontrolled range resets synchronously. Read its live value after the
  // reset event finishes so a later edit cannot be overwritten by the readout.
  useFormReset(input, form, controlled ? undefined : syncHue)
  useLayout(() => {
    if (!controlled) syncHue()
  }, [controlled, initialHue, syncHue])

  // Native input events still report edits when a reset reuses a previously tracked value.
  const changeHue = (event: SyntheticEvent<HTMLInputElement>) => {
    const control = event.currentTarget
    const next = normalizeHue(control.valueAsNumber)
    if (control.matches(":disabled") || (controlled && next === hue)) return
    if (!controlled) setLocalHue(next)
    onValueChange?.(next)
  }

  useLayout(() => {
    const control = input.current
    if (!control) return
    const document = control.ownerDocument
    const view = document.defaultView
    if (!view) return

    const readDirection = () => {
      const next = view.getComputedStyle(control).direction
      setDirection(next === "ltr" || next === "rtl" ? next : undefined)
    }

    const text = new view.MutationObserver(readDirection)
    let textScope: Element | null = null
    const refresh = () => {
      readDirection()
      const ancestor = control.closest('[dir="ltr" i], [dir="rtl" i], [dir="auto" i]')
      // An automatic direction can reverse when the first strong letter changes.
      const scope = ancestor?.matches('[dir="auto" i]') ? ancestor : null
      if (scope === textScope) return
      text.disconnect()
      textScope = scope
      if (scope) text.observe(scope, { subtree: true, childList: true, characterData: true })
    }

    const attributes = new view.MutationObserver(refresh)
    attributes.observe(control, { attributeFilter: ["dir", "class", "lang"] })
    for (let parent = control.parentElement; parent; parent = parent.parentElement) {
      attributes.observe(parent, { attributeFilter: ["dir", "class", "style", "lang"] })
    }
    view.addEventListener("resize", readDirection)
    refresh()
    return () => {
      attributes.disconnect()
      text.disconnect()
      view.removeEventListener("resize", readDirection)
    }
  }, [])

  return (
    <div className={clsx("limo-hue-slider", className)}>
      <div className="limo-hue-slider-heading">
        <label className="limo-field-label" htmlFor={id}>
          {label}
        </label>
        <span className="limo-hue-slider-value" aria-hidden="true">
          {hue}°
        </span>
      </div>
      <input
        ref={input}
        className="limo-hue-slider-control"
        data-direction={direction}
        id={id}
        name={name}
        form={form}
        disabled={disabled}
        type="range"
        min={0}
        max={360}
        step={1}
        value={controlled ? hue : undefined}
        defaultValue={controlled ? undefined : initialHue}
        aria-valuetext={hue + "°"}
        style={{ "--limo-hue-slider-angle": hue } as CSSProperties}
        onChange={controlled ? changeHue : undefined}
        onInput={controlled ? undefined : changeHue}
      />
    </div>
  )
}
