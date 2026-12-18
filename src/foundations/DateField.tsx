"use client"

import { forwardRef, type ReactNode } from "react"
import { Field, Input, type InputProps } from "../controls/fields.js"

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
  { label, description, error, onValueChange, ...props },
  ref,
) {
  return (
    <Field label={label} description={description} error={error}>
      <Input {...props} ref={ref} type="date" onValueChange={(next) => onValueChange?.(next)} />
    </Field>
  )
})
