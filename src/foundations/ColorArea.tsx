"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"
import { clsx } from "clsx"
import { useRef, useState, type CSSProperties, type PointerEvent } from "react"

export interface ColorAreaValue {
  /** Horizontal channel in whole percentages from 0 to 100. */
  readonly saturation: number
  /** Vertical channel in whole percentages from 0 to 100. */
  readonly brightness: number
}

export interface ColorAreaProps {
  label: string
  /** Fixed hue in degrees from 0 to 360. */
  hue: number
  value?: ColorAreaValue
  defaultValue?: ColorAreaValue
  onValueChange?: (value: ColorAreaValue) => void
  disabled?: boolean
  className?: string
  saturationLabel?: string
  brightnessLabel?: string
}

const axisCopy = {
  en: { saturation: "Saturation", brightness: "Brightness" },
  "zh-CN": { saturation: "饱和度", brightness: "亮度" },
} satisfies Record<LimoLocale, { saturation: string; brightness: string }>

const initialValue: ColorAreaValue = { saturation: 50, brightness: 80 }

function clamp(number: number, max: number) {
  return Number.isFinite(number) ? Math.max(0, Math.min(number, max)) : 0
}

function percentage(number: number) {
  return Math.round(clamp(number, 100))
}

function normalize({ saturation, brightness }: ColorAreaValue): ColorAreaValue {
  return { saturation: percentage(saturation), brightness: percentage(brightness) }
}

function toHex(hue: number, { saturation, brightness }: ColorAreaValue) {
  function channel(offset: number) {
    const sector = (offset + hue / 60) % 6
    const chroma = Math.max(0, Math.min(sector, 4 - sector, 1))
    const level = (brightness / 100) * (1 - (saturation / 100) * chroma)
    return Math.round(255 * level)
      .toString(16)
      .padStart(2, "0")
  }

  return "#" + channel(5) + channel(3) + channel(1)
}

function sameChannels(a: ColorAreaValue, b: ColorAreaValue) {
  return a.saturation === b.saturation && a.brightness === b.brightness
}

function ColorAxis({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="limo-color-area-axis">
      {label}
      <span aria-hidden="true">{value}%</span>
      <input
        type="range"
        dir="ltr"
        min={0}
        max={100}
        step={1}
        value={value}
        aria-valuetext={value + "%"}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
      />
    </label>
  )
}

export function ColorArea({
  label,
  hue,
  value,
  defaultValue = initialValue,
  onValueChange,
  disabled,
  className,
  saturationLabel,
  brightnessLabel,
}: ColorAreaProps) {
  const { locale } = useLimoLocale()
  const copy = axisCopy[locale]
  const [local, setLocal] = useState(() => normalize(defaultValue))
  const group = useRef<HTMLFieldSetElement>(null)
  const drag = useRef<{ id: number; last: ColorAreaValue } | null>(null)
  const channels = value === undefined ? local : normalize(value)
  const degrees = clamp(hue, 360)
  const color = toHex(degrees, channels)

  function update(next: ColorAreaValue, previous = channels) {
    if (group.current?.matches(":disabled") || sameChannels(previous, next)) return
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }

  function dragTo(event: PointerEvent<HTMLDivElement>) {
    const gesture = drag.current
    if (!gesture || gesture.id !== event.pointerId) return
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    if (!width || !height) return
    const next = normalize({
      saturation: ((event.clientX - left) / width) * 100,
      brightness: (1 - (event.clientY - top) / height) * 100,
    })
    drag.current = { id: gesture.id, last: next }
    update(next, gesture.last)
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    if (group.current?.matches(":disabled") || drag.current || !event.isPrimary || event.button !== 0)
      return
    drag.current = { id: event.pointerId, last: channels }
    event.currentTarget.setPointerCapture(event.pointerId)
    dragTo(event)
  }

  function stop(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null
  }

  return (
    <fieldset
      className={clsx("limo-color-area", className)}
      ref={group}
      disabled={disabled}
      style={
        {
          "--limo-color-area-hue": degrees,
          "--limo-color-area-saturation": channels.saturation + "%",
          "--limo-color-area-darkness": 100 - channels.brightness + "%",
          "--limo-color-area-sample": color,
        } as CSSProperties
      }
    >
      <legend className="limo-field-label">{label}</legend>
      <div className="limo-color-area-body">
        <div
          className="limo-color-area-plane"
          aria-hidden="true"
          onPointerDown={start}
          onPointerMove={dragTo}
          onPointerUp={stop}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
        >
          <span className="limo-color-area-marker" />
        </div>
        <div className="limo-color-area-value">
          <span className="limo-color-area-swatch" aria-hidden="true" />
          <code>{color}</code>
        </div>
        <ColorAxis
          label={saturationLabel ?? copy.saturation}
          value={channels.saturation}
          onChange={(saturation) => update({ ...channels, saturation: percentage(saturation) })}
        />
        <ColorAxis
          label={brightnessLabel ?? copy.brightness}
          value={channels.brightness}
          onChange={(brightness) => update({ ...channels, brightness: percentage(brightness) })}
        />
      </div>
    </fieldset>
  )
}
