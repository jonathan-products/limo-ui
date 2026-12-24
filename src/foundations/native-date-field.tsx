"use client"

import type { Field as BaseField } from "@base-ui/react/field"
import { forwardRef, useImperativeHandle, useRef, type ReactNode } from "react"
import { Field, Input, type InputProps } from "../controls/fields.js"
import { useFormReset } from "./form-reset.js"

export interface NativeDateFieldProps extends Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "min" | "max"
> {
  label: ReactNode
  description?: ReactNode
  error?: ReactNode
  value?: string
  defaultValue?: string
  min?: string
  max?: string
}

export const NativeDateField = forwardRef<
  HTMLInputElement,
  NativeDateFieldProps & { type: "date" | "datetime-local" }
>(function NativeDateField({ type, label, description, error, onInvalid, onValueChange, ...props }, ref) {
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<BaseField.Root.Actions>(null)
  useImperativeHandle(ref, () => input.current!, [])
  useFormReset(input, props.form, () => {
    if (!error && input.current?.getAttribute("aria-invalid") === "true") field.current?.validate()
  })

  // Date and datetime-local picker chrome/native validation belong to the browser.
  // Keep the input’s ISO-compatible value and do not override the host OS locale.
  return (
    <Field label={label} description={description} error={error} actionsRef={field}>
      <Input
        {...props}
        ref={input}
        type={type}
        onInvalid={(event) => {
          onInvalid?.(event)
          if (!event.defaultPrevented && !error) field.current?.validate()
        }}
        onValueChange={(next) => onValueChange?.(next)}
      />
    </Field>
  )
})
