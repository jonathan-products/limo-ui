"use client"

import { forwardRef } from "react"
import { NativeDateField, type NativeDateFieldProps } from "./native-date-field.js"

export interface DateTimeFieldProps extends NativeDateFieldProps {
  /** Controlled local date and time such as 2028-02-29T09:00, or an empty string. */
  value?: string
  /** Initial local date and time. A native form reset restores this value. */
  defaultValue?: string
  /** Native step in seconds. Defaults to 60. */
  step?: number | string
}

export const DateTimeField = forwardRef<HTMLInputElement, DateTimeFieldProps>(
  function DateTimeField(props, ref) {
    return <NativeDateField {...props} ref={ref} type="datetime-local" />
  },
)
