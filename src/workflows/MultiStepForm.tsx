"use client"

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type FormEvent,
  type ReactNode,
} from "react"
import { ArrowRight } from "lucide-react"
import { clsx } from "clsx"
import { Button } from "../controls/actions.js"
import { AdaptivePanel } from "./AdaptivePanel.js"
import { Stepper, assertStep } from "./Stepper.js"

export interface FormStep {
  label: string
  /** Panels stay mounted. Give fields a name to include their values in FormData. */
  content: ReactNode
  /** Return a user-facing error to prevent advancing this step. */
  validate?: (data: FormData) => string | void | Promise<string | void>
}

export interface MultiStepFormProps extends Omit<
  ComponentPropsWithoutRef<"form">,
  "onSubmit" | "children"
> {
  steps: readonly FormStep[]
  current?: number
  defaultCurrent?: number
  onStepChange?: (step: number) => void
  onComplete: (data: FormData) => void | Promise<void>
  backLabel?: string
  nextLabel?: string
  submitLabel?: string
}

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
const fieldSelector = "input:invalid, select:invalid, textarea:invalid"

/** Check the visible panel first. Also catch skipped required fields at final submit. */
function invalidField(form: HTMLFormElement, current: number, isLast: boolean) {
  const panels = form.querySelectorAll<HTMLFieldSetElement>(
    ":scope > .limo-adaptive > .limo-step-content > .limo-step-body",
  )
  const field = panels[current].querySelector<Field>(fieldSelector)
  if (field) return { field, index: current }
  if (!isLast) return
  for (const [index, panel] of panels.entries()) {
    const skipped = panel.querySelector<Field>(fieldSelector)
    if (skipped) return { field: skipped, index }
  }
}

function useActivePanel(active: number) {
  const panel = useRef<HTMLFieldSetElement>(null)
  const previous = useRef(active)
  useEffect(() => {
    if (previous.current === active) return
    previous.current = active
    const invalid = panel.current?.querySelector<Field>(fieldSelector)
    if (invalid) invalid.focus()
    else panel.current?.focus()
  }, [active])
  return panel
}

function useSubmit(
  active: number,
  steps: readonly FormStep[],
  move: (next: number) => void,
  onComplete: MultiStepFormProps["onComplete"],
) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const request = useRef<symbol | null>(null)
  const isLast = active === steps.length - 1

  // Ignore stale async results when a controlled form is moved externally or unmounted.
  useEffect(() => {
    setError("")
    setPending(false)
    return () => {
      request.current = null
    }
  }, [active])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (request.current) return
    setError("")
    const invalid = invalidField(event.currentTarget, active, isLast)
    if (invalid) {
      if (invalid.index !== active) move(invalid.index)
      else invalid.field.reportValidity()
      return
    }
    const data = new FormData(event.currentTarget)
    const token = Symbol()
    request.current = token
    setPending(true)
    try {
      const message = await steps[active].validate?.(data)
      if (request.current !== token) return
      if (message) setError(message)
      else if (isLast) await onComplete(data)
      else move(active + 1)
    } catch {
      if (request.current === token) setError("Couldn’t save this step. Please try again.")
    } finally {
      if (request.current === token) {
        request.current = null
        setPending(false)
      }
    }
  }
  return { pending, error, submit, isLast }
}

interface ActionsProps extends Pick<MultiStepFormProps, "backLabel" | "nextLabel" | "submitLabel"> {
  pending: boolean
  isLast: boolean
  active: number
  move: (step: number) => void
}

function StepActions({
  pending,
  isLast,
  active,
  move,
  backLabel = "Back",
  nextLabel = "Continue",
  submitLabel = "Finish",
}: ActionsProps) {
  return (
    <div className="limo-step-actions">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={pending || active === 0}
        onClick={() => move(active - 1)}
      >
        {backLabel}
      </Button>
      <Button type="submit" size="sm" loading={pending}>
        {isLast ? submitLabel : nextLabel}
        {!isLast && <ArrowRight aria-hidden="true" size={14} />}
      </Button>
    </div>
  )
}

export const MultiStepForm = forwardRef<HTMLFormElement, MultiStepFormProps>(function MultiStepForm(
  {
    steps,
    current,
    defaultCurrent = 0,
    onStepChange,
    onComplete,
    className,
    backLabel,
    nextLabel,
    submitLabel,
    ...props
  },
  ref,
) {
  const [localStep, setLocalStep] = useState(defaultCurrent)
  const active = current ?? localStep
  assertStep(active, steps.length)
  const panel = useActivePanel(active)
  function move(next: number) {
    if (current === undefined) setLocalStep(next)
    onStepChange?.(next)
  }
  const { pending, error, submit, isLast } = useSubmit(active, steps, move, onComplete)
  return (
    <form
      {...props}
      ref={ref}
      className={clsx("limo-step-form", className)}
      noValidate
      onSubmit={submit}
      aria-busy={pending}
    >
      <Stepper
        steps={steps.map((step) => step.label)}
        current={active}
        onStepChange={pending ? undefined : move}
      />
      <AdaptivePanel active={active}>
        {steps.map(({ label, content }, index) => (
          <fieldset
            key={index}
            ref={index === active ? panel : undefined}
            className="limo-step-body"
            hidden={index !== active}
            tabIndex={-1}
            disabled={pending}
            aria-label={label}
          >
            {content}
          </fieldset>
        ))}
        {error && (
          <div role="alert" className="limo-workflow-error">
            {error}
          </div>
        )}
      </AdaptivePanel>
      <StepActions {...{ pending, isLast, active, move, backLabel, nextLabel, submitLabel }} />
    </form>
  )
})
