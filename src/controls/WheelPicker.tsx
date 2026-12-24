"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
} from "react"
import { clsx } from "clsx"
import { ChevronDown, ChevronUp } from "lucide-react"
import { Button } from "./actions.js"

export interface WheelPickerOption {
  /** Unique option value. */
  value: string
  label: string
  disabled?: boolean
}

export interface WheelPickerProps {
  label: string
  options: readonly WheelPickerOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  disabled?: boolean
  className?: string
}

const en = { previous: "Previous ", next: "Next ", empty: "No options available" }
const copy = {
  en,
  "zh-CN": { previous: "上一项：", next: "下一项：", empty: "暂无可用选项" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const stepThreshold = 28
const wheelPause = 160

function useWheelGestures(
  viewport: RefObject<HTMLDivElement | null>,
  previous: number | undefined,
  next: number | undefined,
  choose: (index: number | undefined) => void,
) {
  const wheel = useRef({ delta: 0, time: 0 })
  const touch = useRef<Touch | null>(null)

  useEffect(() => {
    const node = viewport.current
    if (!node || (previous === undefined && next === undefined)) return

    function onWheel(event: WheelEvent) {
      if (!event.cancelable || event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
      const direction = Math.sign(event.deltaY)
      const index = direction > 0 ? next : previous
      if (index === undefined) return
      event.preventDefault()
      const old = wheel.current
      const continuous = event.timeStamp - old.time < wheelPause && Math.sign(old.delta) === direction
      const distance = event.deltaMode === 0 ? event.deltaY : direction * stepThreshold
      const delta = distance + (continuous ? old.delta : 0)
      const step = Math.abs(delta) >= stepThreshold
      wheel.current = { delta: step ? 0 : delta, time: event.timeStamp }
      if (step) choose(index)
    }

    function onTouchStart(event: TouchEvent) {
      touch.current = event.touches.length === 1 ? event.touches[0] : null
    }

    function onTouchMove(event: TouchEvent) {
      const origin = touch.current
      const point = event.touches[0]
      if (
        !event.cancelable ||
        !origin ||
        event.touches.length !== 1 ||
        point.identifier !== origin.identifier
      )
        return
      const delta = origin.clientY - point.clientY
      if (Math.abs(delta) <= Math.abs(origin.clientX - point.clientX)) return
      const index = delta > 0 ? next : previous
      if (index === undefined) return
      event.preventDefault()
      if (Math.abs(delta) >= stepThreshold) {
        touch.current = point
        choose(index)
      }
    }

    node.addEventListener("wheel", onWheel, { passive: false })
    node.addEventListener("touchstart", onTouchStart, { passive: true })
    node.addEventListener("touchmove", onTouchMove, { passive: false })
    return () => {
      node.removeEventListener("wheel", onWheel)
      node.removeEventListener("touchstart", onTouchStart)
      node.removeEventListener("touchmove", onTouchMove)
    }
  }, [choose, next, previous, viewport])
}

export function WheelPicker({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  className,
}: WheelPickerProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const id = useId()
  const viewport = useRef<HTMLDivElement>(null)
  const typeahead = useRef({ prefix: "", time: 0 })
  const [localValue, setLocalValue] = useState(defaultValue)
  const enabled = options.flatMap((option, index) => (option.disabled ? [] : [index]))
  const first = enabled[0]
  const last = enabled.at(-1)
  const matched = enabled.find((index) => options[index].value === (value ?? localValue))
  const selected = value === undefined ? (matched ?? first) : matched
  const position = selected === undefined ? -1 : enabled.indexOf(selected)
  const previous = disabled ? undefined : position < 0 ? last : enabled[position - 1]
  const next = disabled ? undefined : enabled[position + 1]

  const choose = useCallback(
    (index: number | undefined) => {
      if (disabled || index === undefined || index === selected || options[index].disabled) return
      const nextValue = options[index].value
      if (value === undefined) setLocalValue(nextValue)
      onValueChange?.(nextValue)
    },
    [disabled, onValueChange, options, selected, value],
  )
  useWheelGestures(viewport, previous, next, choose)

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
    const navigation = { ArrowUp: previous, ArrowDown: next, Home: first, End: last }
    if (Object.hasOwn(navigation, event.key)) {
      event.preventDefault()
      choose(navigation[event.key as keyof typeof navigation])
      typeahead.current = { prefix: "", time: 0 }
      return
    }
    if (event.key.length !== 1 || event.key === " ") return
    const lower = event.key.toLocaleLowerCase()
    const recent = event.timeStamp - typeahead.current.time < 500
    const prefix = (recent ? typeahead.current.prefix : "") + lower
    const ordered = [...enabled.slice(position + 1), ...enabled.slice(0, position + 1)]
    function match(query: string) {
      return ordered.find((index) => options[index].label.toLocaleLowerCase().startsWith(query))
    }
    const matchIndex = match(prefix)
    typeahead.current = { prefix: matchIndex === undefined ? lower : prefix, time: event.timeStamp }
    choose(matchIndex ?? match(lower))
  }

  const center = selected ?? first ?? 0
  const unavailable = Boolean(disabled || first === undefined)
  return (
    <div className={clsx("limo-wheel-picker", className)} data-empty={!options.length || undefined}>
      <AdaptiveHeight contentClassName="limo-wheel-content">
        <span id={id + "-label"}>{label}</span>
        <div className="limo-wheel-picker-body">
          <div
            ref={viewport}
            role="listbox"
            aria-labelledby={id + "-label"}
            aria-activedescendant={selected === undefined ? undefined : id + "-" + selected}
            aria-disabled={unavailable || undefined}
            tabIndex={unavailable ? -1 : 0}
            className="limo-wheel-picker-viewport"
            onKeyDown={onKeyDown}
          >
            <div className="limo-wheel-picker-band" aria-hidden />
            <div
              className="limo-wheel-picker-track"
              style={{ "--limo-wheel-center": center } as CSSProperties}
            >
              {options.map((option, index) => (
                <div
                  role="option"
                  id={id + "-" + index}
                  key={option.value}
                  aria-selected={index === selected}
                  aria-disabled={option.disabled || undefined}
                  data-near={Math.abs(center - index) <= 1}
                  className="limo-wheel-picker-option"
                  onClick={() => {
                    if (unavailable || option.disabled) return
                    viewport.current?.focus({ preventScroll: true })
                    choose(index)
                  }}
                >
                  <span title={option.label}>{option.label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="limo-wheel-picker-actions">
            <Button
              variant="ghost"
              iconOnly
              aria-label={m.previous + label}
              aria-disabled={previous === undefined}
              disabled={unavailable}
              onClick={() => choose(previous)}
            >
              <ChevronUp size={17} aria-hidden />
            </Button>
            <Button
              variant="ghost"
              iconOnly
              aria-label={m.next + label}
              aria-disabled={next === undefined}
              disabled={unavailable}
              onClick={() => choose(next)}
            >
              <ChevronDown size={17} aria-hidden />
            </Button>
          </div>
        </div>
        {!options.length && (
          <p className="limo-wheel-picker-empty" role="status">
            {m.empty}
          </p>
        )}
      </AdaptiveHeight>
    </div>
  )
}
