"use client"

import { DirectionProvider } from "@base-ui/react/direction-provider"
import { clsx } from "clsx"
import { Check } from "lucide-react"
import { forwardRef, useImperativeHandle } from "react"
import { useCompositeDirection } from "../useCompositeDirection.js"
import { useRowSelection } from "../useRowSelection.js"
import { RadioGroup, type RadioGroupProps } from "./choices.js"

export type SegmentedProps = RadioGroupProps

export const Segmented = forwardRef<HTMLDivElement, SegmentedProps>(function Segmented(
  { className, options, ...props },
  ref,
) {
  const { ref: groupRef, direction } = useCompositeDirection(props.dir)
  useRowSelection(groupRef, ".limo-check-label:has(.limo-radio[data-checked])", direction, options, "radio")
  useImperativeHandle(ref, () => groupRef.current!, [])

  return (
    <DirectionProvider direction={direction}>
      <RadioGroup
        {...props}
        ref={groupRef}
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
    </DirectionProvider>
  )
})
