"use client"

import { forwardRef } from "react"
import { NativeDateField, type NativeDateFieldProps } from "./native-date-field.js"

export interface DateFieldProps extends NativeDateFieldProps {
  /** Controlled calendar date as YYYY-MM-DD, or an empty string. */
  value?: string
  /** Initial date in YYYY-MM-DD. A native form reset restores this value. */
  defaultValue?: string
}

export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField(props, ref) {
  return <NativeDateField {...props} ref={ref} type="date" />
})
