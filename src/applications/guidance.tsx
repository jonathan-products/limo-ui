"use client"

import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox } from "../controls/choices.js"
import { Alert, Progress } from "../controls/status.js"
import { Dialog } from "../overlays/surfaces.js"

export * from "./guidance-gestures.js"

export interface OnboardingItem {
  id: string
  label: string
  description?: ReactNode
  completed?: boolean
  disabled?: boolean
}

export interface OnboardingChecklistProps {
  items: readonly OnboardingItem[]
  label?: string
  onCheckedChange?: (id: string, completed: boolean) => void
}

export function OnboardingChecklist({
  items,
  label = "Setup checklist",
  onCheckedChange,
}: OnboardingChecklistProps) {
  const prefix = useId()
  const completed = items.filter((item) => item.completed).length
  return (
    <section className="limo-checklist" aria-label={label}>
      <Progress value={completed} max={Math.max(1, items.length)} label="Setup progress" />
      <div className="limo-guidance-note">
        {completed} of {items.length} complete
      </div>
      <ul>
        {items.map((item, index) => {
          const descriptionId = prefix + "-" + index
          return (
            <li key={item.id}>
              <Checkbox
                label={item.label}
                aria-describedby={item.description ? descriptionId : undefined}
                checked={item.completed ?? false}
                disabled={item.disabled || !onCheckedChange}
                onCheckedChange={(checked) => onCheckedChange?.(item.id, checked)}
              />
              {item.description && (
                <div className="limo-guidance-note" id={descriptionId}>
                  {item.description}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export interface ProductTourStep {
  id: string
  title: string
  description?: ReactNode
  content?: ReactNode
}

export interface ProductTourProps {
  steps: readonly ProductTourStep[]
  trigger?: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  current?: number
  onStepChange?: (index: number) => void
  onComplete?: () => void
}

export function ProductTour({
  steps,
  trigger = <Button variant="secondary">Start tour</Button>,
  open,
  onOpenChange,
  current,
  onStepChange,
  onComplete,
}: ProductTourProps) {
  const [localOpen, setLocalOpen] = useState(false)
  const [localStep, setLocalStep] = useState(0)
  const index = Math.max(0, Math.min(current ?? localStep, steps.length - 1))
  const active = steps[index]
  if (!active) return null

  function navigate(next: number) {
    if (current === undefined) setLocalStep(next)
    onStepChange?.(next)
  }

  function changeOpen(next: boolean) {
    if (open === undefined) setLocalOpen(next)
    if (next && current === undefined) setLocalStep(0)
    onOpenChange?.(next)
  }

  const end = index === steps.length - 1
  return (
    <Dialog
      title={active.title}
      description={active.description}
      trigger={trigger}
      open={open ?? localOpen}
      onOpenChange={changeOpen}
      footer={
        <div className="limo-guidance-actions">
          <span className="limo-guidance-note" role="status">
            Step {index + 1} of {steps.length}
          </span>
          <Button size="sm" variant="secondary" disabled={index === 0} onClick={() => navigate(index - 1)}>
            Previous
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (end) {
                changeOpen(false)
                onComplete?.()
              } else {
                navigate(index + 1)
              }
            }}
          >
            {end ? "Done" : "Next"}
          </Button>
        </div>
      }
    >
      {active.content && (
        <div className="limo-tour-content" key={active.id}>
          {active.content}
        </div>
      )}
    </Dialog>
  )
}

export interface UnsavedChangesPromptProps {
  dirty: boolean
  onLeave: () => void
  warnOnUnload?: boolean
  leaveLabel?: string
}

export function UnsavedChangesPrompt({
  dirty,
  onLeave,
  warnOnUnload = true,
  leaveLabel = "Leave page",
}: UnsavedChangesPromptProps) {
  const [open, setOpen] = useState(false)
  const launcher = useRef<HTMLButtonElement>(null)
  const keepEditing = useRef<HTMLButtonElement>(null)
  const leaving = useRef(false)

  useEffect(() => {
    if (!dirty || !warnOnUnload) return
    const warn = (event: BeforeUnloadEvent) => {
      if (!leaving.current) event.preventDefault()
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty, warnOnUnload])

  useEffect(() => {
    if (!dirty) setOpen(false)
  }, [dirty])

  return (
    <>
      <Button variant="secondary" ref={launcher} onClick={() => (dirty ? setOpen(true) : onLeave())}>
        {leaveLabel}
      </Button>
      <Dialog
        title="Unsaved changes"
        description="Leaving will discard your changes."
        open={open}
        onOpenChange={setOpen}
        initialFocus={keepEditing}
        finalFocus={launcher}
        footer={
          <div className="limo-guidance-actions">
            <Button variant="secondary" ref={keepEditing} onClick={() => setOpen(false)}>
              Keep editing
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setOpen(false)
                leaving.current = true
                try {
                  onLeave()
                } finally {
                  // Keep protecting the draft if the host cancels the navigation.
                  leaving.current = false
                }
              }}
            >
              Discard changes
            </Button>
          </div>
        }
      >
        {null}
      </Dialog>
    </>
  )
}

export interface OfflineBannerProps {
  online?: boolean
  onRetry?: () => void
  message?: ReactNode
}

export function OfflineBanner({ online, onRetry, message = "You're offline." }: OfflineBannerProps) {
  const [connected, setConnected] = useState(true)
  useEffect(() => {
    if (online !== undefined) return
    const update = () => setConnected(navigator.onLine)
    update()
    window.addEventListener("online", update)
    window.addEventListener("offline", update)
    return () => {
      window.removeEventListener("online", update)
      window.removeEventListener("offline", update)
    }
  }, [online])

  if (online ?? connected) return null
  return (
    <Alert tone="warning" className="limo-offline-banner">
      <div className="limo-offline-banner-content">
        <span>{message}</span>
        {onRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </Alert>
  )
}

export interface SessionTimeoutWarningProps {
  /** Unix deadline in milliseconds. */
  expiresAt: number
  /** Warning window in milliseconds. */
  warnBefore?: number
  onExtend?: () => void | Promise<void>
  onExpire?: () => void
}

export function SessionTimeoutWarning({
  expiresAt,
  warnBefore = 120000,
  onExtend,
  onExpire,
}: SessionTimeoutWarningProps) {
  const [now, setNow] = useState(() => Date.now())
  const [state, setState] = useState<"ready" | "pending" | "error">("ready")
  const busy = useRef(false)
  const expiredDeadline = useRef<number | undefined>(undefined)

  const remaining = expiresAt - now
  useEffect(() => {
    const initial = Date.now()
    setNow(initial)
    if (!Number.isFinite(expiresAt) || expiresAt <= initial) return
    const update = () => {
      const time = Date.now()
      setNow(time)
      if (time >= expiresAt) window.clearInterval(clock)
    }
    const clock = window.setInterval(update, 1000)
    const expiry = window.setTimeout(update, Math.min(expiresAt - initial, 2147483647))
    return () => {
      window.clearInterval(clock)
      window.clearTimeout(expiry)
    }
  }, [expiresAt])

  useEffect(() => {
    if (remaining > 0 || !Number.isFinite(expiresAt) || expiredDeadline.current === expiresAt) return
    expiredDeadline.current = expiresAt
    onExpire?.()
  }, [expiresAt, remaining, onExpire])

  async function extend() {
    if (busy.current || !onExtend) return
    busy.current = true
    setState("pending")
    try {
      await onExtend()
      setState("ready")
    } catch {
      setState("error")
    } finally {
      busy.current = false
    }
  }

  if (!Number.isFinite(remaining) || remaining > warnBefore) return null

  const seconds = Math.ceil(remaining / 1000)
  const time = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
  return (
    <AdaptiveHeight className="limo-session-notice">
      {remaining <= 0 ? (
        <Alert tone="danger">Session expired.</Alert>
      ) : (
        <section className="limo-guidance-stack" aria-label="Session timeout">
          <Alert tone="warning">Session expiring.</Alert>
          <div className="limo-guidance-actions">
            <span aria-live="off">{time} remaining</span>
            {onExtend && (
              <Button size="sm" variant="secondary" loading={state === "pending"} onClick={extend}>
                Stay signed in
              </Button>
            )}
          </div>
          {state === "error" && <Alert tone="danger">The session could not be extended. Try again.</Alert>}
        </section>
      )}
    </AdaptiveHeight>
  )
}

export interface UndoableActionProps {
  label: ReactNode
  onApply: () => void | Promise<void>
  onUndo: () => void | Promise<void>
  undoWindowMs?: number
  appliedMessage?: ReactNode
  undoLabel?: ReactNode
}

export function UndoableAction({
  label,
  onApply,
  onUndo,
  undoWindowMs = 5000,
  appliedMessage = "Change applied.",
  undoLabel = "Undo",
}: UndoableActionProps) {
  const [state, setState] = useState<"ready" | "applying" | "undoable" | "reverting" | "done">("ready")
  const [error, setError] = useState("")
  const until = useRef(0)
  const busy = useRef(false)
  const action = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (state !== "undoable") return
    const timer = window.setTimeout(() => setState("done"), Math.max(0, until.current - Date.now()))
    return () => window.clearTimeout(timer)
  }, [state])

  async function apply() {
    if (busy.current || state !== "ready") return
    busy.current = true
    setError("")
    setState("applying")
    try {
      await onApply()
      until.current = Date.now() + Math.max(0, undoWindowMs)
      setState("undoable")
    } catch {
      setError("Could not apply the change.")
      setState("ready")
    } finally {
      busy.current = false
    }
  }

  async function undo() {
    if (busy.current || state !== "undoable") return
    if (Date.now() >= until.current) {
      setState("done")
      return
    }
    busy.current = true
    setError("")
    setState("reverting")
    try {
      await onUndo()
      setState("ready")
      requestAnimationFrame(() => action.current?.focus())
    } catch {
      setError("Could not undo the change.")
      setState("undoable")
    } finally {
      busy.current = false
    }
  }

  return (
    <div className="limo-guidance-stack">
      {state === "ready" || state === "applying" ? (
        <Button ref={action} loading={state === "applying"} onClick={apply}>
          {label}
        </Button>
      ) : (
        <div className="limo-guidance-actions">
          <span role="status">{appliedMessage}</span>
          {state !== "done" && (
            <Button variant="secondary" loading={state === "reverting"} onClick={undo}>
              {undoLabel}
            </Button>
          )}
        </div>
      )}
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  )
}
