"use client"

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactElement,
  type RefObject,
  type ReactNode,
} from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox } from "../controls/choices.js"
import { Alert, Progress } from "../controls/status.js"
import { TourSurface } from "./guidance-tour.js"
import { Dialog } from "../overlays/surfaces.js"

const en = {
  "Setup checklist": "Setup checklist",
  "Setup progress": "Setup progress",
  "Start tour": "Start tour",
  Previous: "Previous",
  Done: "Done",
  Next: "Next",
  "Leave page": "Leave page",
  "Unsaved changes": "Unsaved changes",
  "Leaving will discard your changes.": "Leaving will discard your changes.",
  "Keep editing": "Keep editing",
  "Discard changes": "Discard changes",
  "You're offline.": "You're offline.",
  "Try again": "Try again",
  "Session expired.": "Session expired.",
  "Session timeout": "Session timeout",
  "Session expiring.": "Session expiring.",
  "Stay signed in": "Stay signed in",
  "The session could not be extended. Try again.": "The session could not be extended. Try again.",
  "Change applied.": "Change applied.",
  Undo: "Undo",
  "Could not apply the change.": "Could not apply the change.",
  "Could not undo the change.": "Could not undo the change.",
}
const guidanceCopy = {
  en,
  "zh-CN": {
    "Setup checklist": "设置清单",
    "Setup progress": "设置进度",
    "Start tour": "开始引导",
    Previous: "上一步",
    Done: "完成",
    Next: "下一步",
    "Leave page": "离开页面",
    "Unsaved changes": "未保存的更改",
    "Leaving will discard your changes.": "离开后会丢弃更改。",
    "Keep editing": "继续编辑",
    "Discard changes": "丢弃更改",
    "You're offline.": "当前离线。",
    "Try again": "重试",
    "Session expired.": "会话已过期。",
    "Session timeout": "会话超时",
    "Session expiring.": "会话即将过期。",
    "Stay signed in": "保持登录",
    "The session could not be extended. Try again.": "无法延长会话，请重试。",
    "Change applied.": "更改已应用。",
    Undo: "撤销",
    "Could not apply the change.": "无法应用更改。",
    "Could not undo the change.": "无法撤销更改。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

function useGuidanceCopy() {
  const { locale } = useLimoLocale()
  return { locale, t: (key: keyof typeof en) => guidanceCopy[locale][key] }
}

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

export function OnboardingChecklist({ items, label, onCheckedChange }: OnboardingChecklistProps) {
  const { t, locale } = useGuidanceCopy()
  const prefix = useId()
  const completed = items.filter((item) => item.completed).length
  return (
    <section className="limo-checklist" aria-label={label ?? t("Setup checklist")}>
      <Progress value={completed} max={Math.max(1, items.length)} label={t("Setup progress")} />
      <div className="limo-guidance-note">
        {locale === "zh-CN"
          ? `已完成 ${completed} / ${items.length} 项`
          : `${completed} of ${items.length} complete`}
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
  /** Highlight this live element. A missing target leaves the tour navigable. */
  target?: RefObject<HTMLElement | null>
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
  trigger,
  open,
  onOpenChange,
  current,
  onStepChange,
  onComplete,
}: ProductTourProps) {
  const { t, locale } = useGuidanceCopy()
  const [localOpen, setLocalOpen] = useState(false)
  const [localStep, setLocalStep] = useState(0)
  const forward = useRef<HTMLButtonElement>(null)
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
  const Surface = steps.some((step) => step.target) ? TourSurface : Dialog
  return (
    <Surface
      target={active.target}
      title={active.title}
      description={active.description}
      trigger={trigger ?? <Button variant="secondary">{t("Start tour")}</Button>}
      open={open ?? localOpen}
      onOpenChange={changeOpen}
      footer={
        <div className="limo-guidance-actions">
          <span className="limo-guidance-note" role="status">
            {locale === "zh-CN"
              ? `第 ${index + 1} 步 / 共 ${steps.length} 步`
              : `Step ${index + 1} of ${steps.length}`}
          </span>
          <Button
            size="sm"
            variant="secondary"
            disabled={index === 0}
            onClick={() => {
              // Previous becomes disabled on step one. Keep keyboard focus inside the tour.
              if (index === 1) forward.current?.focus({ preventScroll: true })
              navigate(index - 1)
            }}
          >
            {t("Previous")}
          </Button>
          <Button
            ref={forward}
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
            {end ? t("Done") : t("Next")}
          </Button>
        </div>
      }
    >
      {active.content && (
        <div className="limo-tour-content" key={active.id}>
          {active.content}
        </div>
      )}
    </Surface>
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
  leaveLabel,
}: UnsavedChangesPromptProps) {
  const { t } = useGuidanceCopy()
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
        {leaveLabel ?? t("Leave page")}
      </Button>
      <Dialog
        title={t("Unsaved changes")}
        description={t("Leaving will discard your changes.")}
        open={open}
        onOpenChange={setOpen}
        initialFocus={keepEditing}
        finalFocus={launcher}
        footer={
          <div className="limo-guidance-actions">
            <Button variant="secondary" ref={keepEditing} onClick={() => setOpen(false)}>
              {t("Keep editing")}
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
              {t("Discard changes")}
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

export function OfflineBanner({ online, onRetry, message }: OfflineBannerProps) {
  const { t } = useGuidanceCopy()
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
        <span>{message === undefined ? t("You're offline.") : message}</span>
        {onRetry && (
          <Button size="sm" variant="secondary" onClick={onRetry}>
            {t("Try again")}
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
  const { t, locale } = useGuidanceCopy()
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
        <Alert tone="danger">{t("Session expired.")}</Alert>
      ) : (
        <section className="limo-guidance-stack" aria-label={t("Session timeout")}>
          <Alert tone="warning">{t("Session expiring.")}</Alert>
          <div className="limo-guidance-actions">
            <span aria-live="off">{locale === "zh-CN" ? `剩余 ${time}` : `${time} remaining`}</span>
            {onExtend && (
              <Button size="sm" variant="secondary" loading={state === "pending"} onClick={extend}>
                {t("Stay signed in")}
              </Button>
            )}
          </div>
          {state === "error" && (
            <Alert tone="danger">{t("The session could not be extended. Try again.")}</Alert>
          )}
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
  appliedMessage,
  undoLabel,
}: UndoableActionProps) {
  const { t } = useGuidanceCopy()
  const [state, setState] = useState<"ready" | "applying" | "undoable" | "reverting" | "done">("ready")
  const [error, setError] = useState<"" | "Could not apply the change." | "Could not undo the change.">("")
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
          <span role="status">{appliedMessage === undefined ? t("Change applied.") : appliedMessage}</span>
          {state !== "done" && (
            <Button variant="secondary" loading={state === "reverting"} onClick={undo}>
              {undoLabel === undefined ? t("Undo") : undoLabel}
            </Button>
          )}
        </div>
      )}
      {error && <Alert tone="danger">{t(error)}</Alert>}
    </div>
  )
}
