"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { forwardRef, type ComponentPropsWithoutRef } from "react"
import { Check } from "lucide-react"
import { clsx } from "clsx"

const messages = { en: "Progress", "zh-CN": "进度" } satisfies Record<LimoLocale, string>

export interface StepperProps extends Omit<ComponentPropsWithoutRef<"ol">, "children"> {
  steps: readonly string[]
  /** Current step, counted from zero. */
  current: number
  /** Enables navigation back to completed steps. */
  onStepChange?: (step: number) => void
}

export function assertStep(current: number, count: number) {
  if (!Number.isInteger(current) || current < 0 || current >= count) {
    throw new RangeError("The current step must be a valid index in a non-empty steps array.")
  }
}

export const Stepper = forwardRef<HTMLOListElement, StepperProps>(function Stepper(
  { steps, current, onStepChange, className, ...props },
  ref,
) {
  const { locale } = useLimoLocale()
  assertStep(current, steps.length)
  return (
    <ol
      ref={ref}
      role="list"
      aria-label={messages[locale]}
      {...props}
      className={clsx("limo-stepper", className)}
    >
      {steps.map((label, index) => {
        const complete = index < current
        const active = index === current
        const content = (
          <>
            <span className="limo-step-marker" aria-hidden="true">
              {complete ? <Check size={14} strokeWidth={2.75} /> : index + 1}
            </span>
            <span>{label}</span>
          </>
        )
        return (
          <li key={index} aria-current={active ? "step" : undefined} data-complete={complete || undefined}>
            {complete && onStepChange ? (
              <button type="button" className="limo-step" onClick={() => onStepChange(index)}>
                {content}
              </button>
            ) : (
              <span className="limo-step">{content}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
})
