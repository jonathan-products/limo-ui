"use client"

import { DirectionProvider, useDirection } from "@base-ui/react/direction-provider"
import { clsx } from "clsx"
import { Check } from "lucide-react"
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import { useRowSelection } from "../useRowSelection.js"
import { RadioGroup, type RadioGroupProps } from "./choices.js"

export type SegmentedProps = RadioGroupProps

export const Segmented = forwardRef<HTMLDivElement, SegmentedProps>(function Segmented(
  { className, options, ...props },
  ref,
) {
  const groupRef = useRef<HTMLDivElement>(null)
  const inheritedDirection = useDirection()
  const explicitDirection = props.dir === "ltr" || props.dir === "rtl" ? props.dir : undefined
  const [observedDirection, setObservedDirection] = useState<"ltr" | "rtl">()
  const direction = explicitDirection ?? observedDirection ?? inheritedDirection
  useRowSelection(groupRef, ".limo-check-label:has(.limo-radio[data-checked])", direction, options, "radio")
  useImperativeHandle(ref, () => groupRef.current!, [])

  useEffect(() => {
    if (explicitDirection) {
      setObservedDirection(undefined)
      return
    }
    const group = groupRef.current
    const view = group?.ownerDocument.defaultView
    if (!group || !view) return

    const readDirection = () => {
      const actual = view.getComputedStyle(group).direction || group.closest("[dir]")?.getAttribute("dir")
      setObservedDirection(actual === "ltr" || actual === "rtl" ? actual : undefined)
    }

    // Base UI handles navigation from its context while flex layout follows DOM direction.
    const observer = new view.MutationObserver(readDirection)
    for (let element: HTMLElement | null = group; element; element = element.parentElement) {
      observer.observe(element, { attributes: true, attributeFilter: ["dir", "class", "style"] })
    }
    readDirection()
    return () => observer.disconnect()
  }, [explicitDirection])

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
