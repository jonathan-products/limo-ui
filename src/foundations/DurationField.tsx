"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import type { Field as BaseField } from "@base-ui/react/field"
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { Field, Input, type InputProps } from "../controls/fields.js"
import { useFormReset } from "./form-reset.js"

const en = {
  instruction: "Enter whole minutes.",
  min: "min",
  equivalent: "Equivalent",
  equivalentLabel: "Duration equivalent",
  minutes: (value: number) => (value === 1 ? "1 minute" : value + " minutes"),
  hours: (value: number) => (value === 1 ? "1 hour" : value + " hours"),
}
const copy = {
  en,
  "zh-CN": {
    instruction: "请输入整数分钟。",
    min: "分钟",
    equivalent: "等效时长",
    equivalentLabel: "时长换算",
    minutes: (value: number) => value + " 分钟",
    hours: (value: number) => value + " 小时",
  },
} satisfies Record<LimoLocale, typeof en>

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

export interface DurationFieldProps extends Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "min" | "max" | "step" | "inputMode" | "onValueChange"
> {
  label: ReactNode
  description?: ReactNode
  error?: ReactNode
  /** Controlled elapsed minutes. Pass null to display an empty field. */
  value?: number | null
  /** Initial elapsed minutes, restored by native form reset when uncontrolled. */
  defaultValue?: number
  /** Minimum whole minutes. Defaults to zero. */
  min?: number
  /** Maximum whole minutes. Defaults to Number.MAX_SAFE_INTEGER. */
  max?: number
  /** Step in whole minutes. Defaults to one. */
  step?: number
  /** Receives whole minutes, or null when the input is empty or not a whole duration. */
  onValueChange?: (minutes: number | null) => void
}

function wholeMinutes(value: number | null | undefined) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null
}

function durationEquivalent(minutes: number | null, words: typeof en) {
  if (minutes === null) return "—"
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60
  const minuteText = words.minutes(remaining)
  if (!hours) return minuteText
  const hourText = words.hours(hours)
  return remaining ? hourText + " " + minuteText : hourText
}

export const DurationField = forwardRef<HTMLInputElement, DurationFieldProps>(function DurationField(
  {
    label,
    description,
    error,
    value,
    defaultValue,
    min,
    max,
    step,
    onValueChange,
    onChange,
    onInput,
    onInvalid,
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const words = copy[locale]
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<BaseField.Root.Actions>(null)
  const controlled = value !== undefined
  const initial = wholeMinutes(defaultValue)
  const [local, setLocal] = useState(initial)
  const minutes = controlled ? wholeMinutes(value) : local
  useImperativeHandle(ref, () => input.current!, [])

  const readCurrent = useCallback(() => {
    if (input.current) setLocal(wholeMinutes(input.current.valueAsNumber))
  }, [])
  useLayout(() => {
    if (!controlled) readCurrent()
  }, [controlled, initial, readCurrent])

  useFormReset(input, props.form, () => {
    if (!controlled) readCurrent()
    if (!error && input.current?.getAttribute("aria-invalid") === "true") field.current?.validate()
  })

  return (
    <Field
      label={label}
      description={
        <>
          {words.instruction}
          {description != null && <> {description}</>}
        </>
      }
      error={error}
      actionsRef={field}
    >
      <div className="limo-duration-field-entry">
        <Input
          {...props}
          ref={input}
          type="number"
          inputMode="numeric"
          min={wholeMinutes(min) ?? 0}
          max={wholeMinutes(max) ?? Number.MAX_SAFE_INTEGER}
          step={wholeMinutes(step) || 1}
          value={controlled ? (minutes ?? "") : undefined}
          defaultValue={controlled ? undefined : (initial ?? "")}
          onInput={(event) => {
            onInput?.(event)
            if (!controlled) {
              const next = wholeMinutes(event.currentTarget.valueAsNumber)
              setLocal(next)
              if (!event.defaultPrevented) onValueChange?.(next)
            }
          }}
          onChange={(event) => {
            onChange?.(event)
            if (controlled && !event.defaultPrevented)
              onValueChange?.(wholeMinutes(event.currentTarget.valueAsNumber))
          }}
          onInvalid={(event) => {
            onInvalid?.(event)
            if (!event.defaultPrevented && !error) field.current?.validate()
          }}
        />
        <span className="limo-duration-field-unit" aria-hidden="true">
          {words.min}
        </span>
      </div>
      <div className="limo-duration-field-summary">
        <span>{words.equivalent}</span>
        <output aria-label={words.equivalentLabel} aria-live="off">
          {durationEquivalent(minutes, words)}
        </output>
      </div>
    </Field>
  )
})
