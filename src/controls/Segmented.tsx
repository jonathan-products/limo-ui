"use client"

import { clsx } from "clsx"
import { Check } from "lucide-react"
import { forwardRef } from "react"
import { RadioGroup, type RadioGroupProps } from "./choices.js"

export type SegmentedProps = RadioGroupProps

export const Segmented = forwardRef<HTMLDivElement, SegmentedProps>(function Segmented(
  { className, options, ...props },
  ref,
) {
  return (
    <RadioGroup
      {...props}
      ref={ref}
      className={clsx("limo-segmented", className)}
      options={options.map((option) => ({
        ...option,
        label: (
          <span className="limo-segmented-label">
            <Check className="limo-segmented-check" size={14} strokeWidth={2.25} aria-hidden="true" />
            <span>{option.label}</span>
          </span>
        ),
      }))}
    />
  )
})
