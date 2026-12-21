"use client"

import { clsx } from "clsx"
import { useId, type CSSProperties } from "react"
import { hexColor } from "./hex-color.js"
import { useColorRange } from "./use-color-range.js"

export interface AlphaSliderProps {
  label: string
  /** Opaque three- or six-digit hex color. Defaults to blue. */
  color?: string
  /** Controlled opacity as a whole percentage from 0 through 100. */
  value?: number
  /** Starting opacity and the value restored by a native form reset. Defaults to 100. */
  defaultValue?: number
  onValueChange?: (value: number) => void
  name?: string
  form?: string
  disabled?: boolean
  className?: string
}

function normalizeAlpha(value: number) {
  return Number.isFinite(value) ? Math.round(Math.max(0, Math.min(100, value))) : 100
}

export function AlphaSlider({
  label,
  color,
  value,
  defaultValue = 100,
  onValueChange,
  name,
  form,
  disabled,
  className,
}: AlphaSliderProps) {
  const id = useId()
  const { current, inputProps } = useColorRange({
    value,
    defaultValue,
    normalize: normalizeAlpha,
    onValueChange,
    form,
  })
  const percent = current + "%"

  return (
    <div className={clsx("limo-alpha-slider", className)}>
      <div className="limo-alpha-slider-heading">
        <label className="limo-field-label" htmlFor={id}>
          {label}
        </label>
        <span className="limo-alpha-slider-value" aria-hidden="true">
          {percent}
        </span>
      </div>
      <input
        {...inputProps}
        className="limo-alpha-slider-control"
        id={id}
        name={name}
        disabled={disabled}
        type="range"
        min={0}
        max={100}
        step={1}
        aria-valuetext={percent}
        style={{ "--limo-alpha-slider-color": hexColor(color) ?? "#2563eb" } as CSSProperties}
      />
    </div>
  )
}
