"use client"

import { clsx } from "clsx"
import { useId, type CSSProperties } from "react"
import { useColorRange } from "./use-color-range.js"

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
  const { current: hue, inputProps } = useColorRange({
    value,
    defaultValue,
    normalize: normalizeHue,
    onValueChange,
    form,
  })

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
        {...inputProps}
        className="limo-hue-slider-control"
        id={id}
        name={name}
        disabled={disabled}
        type="range"
        min={0}
        max={360}
        step={1}
        aria-valuetext={hue + "°"}
        style={{ "--limo-hue-slider-angle": hue } as CSSProperties}
      />
    </div>
  )
}
