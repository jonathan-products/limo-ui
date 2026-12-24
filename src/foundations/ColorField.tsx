"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { Field as BaseField } from "@base-ui/react/field"
import { clsx } from "clsx"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Field, Input } from "../controls/fields.js"
import { useFormReset } from "./form-reset.js"
import { hexColor } from "./hex-color.js"

export interface ColorFieldMessages {
  invalid: string
  required: string
  unaccepted: string
  noColor: string
  preview: (color: string) => string
}

export interface ColorFieldProps {
  label: ReactNode
  description?: ReactNode
  /** The accepted hex value. Pass null to control an empty field. */
  value?: string | null
  defaultValue?: string
  /** Receives canonical #rrggbb or null when an optional field is cleared. */
  onValueChange?: (value: string | null) => void
  name?: string
  form?: string
  required?: boolean
  disabled?: boolean
  placeholder?: string
  messages?: Partial<ColorFieldMessages>
  className?: string
}

const en: ColorFieldMessages = {
  invalid: "Enter a hex color such as #369 or #336699.",
  required: "Enter a color.",
  unaccepted: "This color has not been accepted.",
  noColor: "No color selected",
  preview: (color) => "Color preview " + color,
}

const copy = {
  en,
  "zh-CN": {
    invalid: "请输入十六进制颜色，例如 #369 或 #336699。",
    required: "请输入颜色。",
    unaccepted: "此颜色尚未被接受。",
    noColor: "未选择颜色",
    preview: (color) => "颜色预览 " + color,
  },
} satisfies Record<LimoLocale, ColorFieldMessages>

const useValidityEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

function readDraft(text: string) {
  return text === "" ? null : hexColor(text.trim())
}

type Edit = { text: string; base: string | null }

export function ColorField({
  label,
  description,
  value,
  defaultValue,
  onValueChange,
  name,
  form,
  required,
  disabled,
  placeholder = "#336699",
  messages,
  className,
}: ColorFieldProps) {
  const { locale } = useLimoLocale()
  const defaults = copy[locale]
  const input = useRef<HTMLInputElement>(null)
  const actions = useRef<BaseField.Root.Actions>(null)
  const resetFeedback = useRef(false)
  const controlled = value !== undefined
  const [local, setLocal] = useState(() => hexColor(defaultValue?.trim()) ?? null)
  const [edit, setEdit] = useState<Edit | null>(null)
  const [showError, setShowError] = useState(false)
  const [resetCount, setResetCount] = useState(0)
  const color = controlled ? (hexColor(value?.trim()) ?? null) : local
  const words = { ...defaults, ...messages }
  let currentEdit = edit
  if (edit && edit.base !== color) {
    // Acceptance keeps the raw text and caret, but a later owner change supersedes that edit.
    currentEdit = readDraft(edit.text) === color ? { ...edit, base: color } : null
    setEdit(currentEdit)
    if (!currentEdit) setShowError(false)
  }

  const text = currentEdit?.text ?? color ?? ""
  const candidate = readDraft(text)
  const rejected = controlled && candidate !== undefined && candidate !== color
  const issue =
    candidate === undefined
      ? "invalid"
      : required && candidate === null
        ? "required"
        : rejected
          ? "unaccepted"
          : null
  const message = issue === null ? "" : words[issue]
  const error = issue === null ? "" : message?.trim() ? message : defaults[issue]

  useValidityEffect(() => {
    const control = input.current
    if (!control) return
    if (resetFeedback.current) {
      resetFeedback.current = false
      // This clears Field's last validation result while keeping the native control mounted.
      const required = control.required
      try {
        control.required = false
        control.setCustomValidity("")
        actions.current?.validate()
      } finally {
        control.required = required
        control.setCustomValidity(error)
      }
      return
    }
    control.setCustomValidity(error)
    if (!error && control.getAttribute("aria-invalid") === "true") actions.current?.validate()
  }, [error, resetCount])

  const reset = useCallback(() => {
    const initial = hexColor((controlled ? value : defaultValue)?.trim()) ?? null
    if (!controlled) setLocal(initial)
    // A required empty control still fails native validation, but a reset should clear old feedback.
    if (required && initial === null && input.current?.getAttribute("aria-invalid") === "true") {
      resetFeedback.current = true
      setResetCount((count) => count + 1)
    }
    setEdit(null)
    setShowError(false)
  }, [controlled, defaultValue, required, value])
  useFormReset(input, form, reset)

  function change(nextText: string) {
    setEdit({ text: nextText, base: color })
    const next = readDraft(nextText)
    if (next === undefined || next === color || (required && next === null)) return
    if (!controlled) setLocal(next)
    onValueChange?.(next)
  }

  function finish() {
    setShowError(true)
    if (!issue) setEdit(null)
  }

  return (
    <Field
      label={label}
      description={description}
      error={showError && !disabled ? error : undefined}
      disabled={disabled}
      actionsRef={actions}
      className={clsx("limo-color-field", className)}
    >
      <div className="limo-color-field-editor">
        <span
          className="limo-color-field-preview"
          role="img"
          aria-label={color ? words.preview(color) : words.noColor}
          data-empty={color === null || undefined}
          style={{ backgroundColor: color ?? undefined }}
        />
        <Input
          ref={input}
          type="text"
          dir="ltr"
          form={form}
          required={required}
          value={text}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          onValueChange={change}
          onBlur={finish}
          onInvalid={() => setShowError(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) finish()
          }}
        />
      </div>
      {name && candidate && !issue && (
        <BaseField.Root disabled={disabled} hidden>
          <Input type="hidden" name={name} form={form} value={candidate} />
        </BaseField.Root>
      )}
    </Field>
  )
}
