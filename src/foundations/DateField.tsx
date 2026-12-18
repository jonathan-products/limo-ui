"use client"

import type { Field as BaseField } from "@base-ui/react/field"
import { forwardRef, useImperativeHandle, useRef, type ReactNode } from "react"
import { Field, Input, type InputProps } from "../controls/fields.js"
import { useFormReset } from "./form-reset.js"

export interface DateFieldProps extends Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "min" | "max"
> {
  label: ReactNode
  description?: ReactNode
  error?: ReactNode
  /** Controlled calendar date as YYYY-MM-DD, or an empty string. */
  value?: string
  /** Initial date in YYYY-MM-DD. A native form reset restores this value. */
  defaultValue?: string
  min?: string
  max?: string
}

export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField(
  { label, description, error, onInvalid, onValueChange, ...props },
  ref,
) {
  const input = useRef<HTMLInputElement>(null)
  const field = useRef<BaseField.Root.Actions>(null)
  useImperativeHandle(ref, () => input.current!, [])
  useFormReset(input, props.form, () => {
    if (!error && input.current?.getAttribute("aria-invalid") === "true") field.current?.validate()
  })

  return (
    <Field label={label} description={description} error={error} actionsRef={field}>
      <Input
        {...props}
        ref={input}
        type="date"
        onInvalid={(event) => {
          onInvalid?.(event)
          if (!event.defaultPrevented && !error) field.current?.validate()
        }}
        onValueChange={(next) => onValueChange?.(next)}
      />
    </Field>
  )
})
