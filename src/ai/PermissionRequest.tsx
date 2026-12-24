"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { ChevronDown, Shield, ShieldAlert } from "lucide-react"
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Segmented } from "../controls/Segmented.js"
import { useLimoLocale } from "../locale.js"
import { permissionCopy } from "./permission-request-copy.js"

const useScopeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

export type PermissionRisk = "low" | "medium" | "high" | "destructive"
export type PermissionStatus = "pending" | "granted" | "denied" | "revoked" | "expired"
export type PermissionOutcome = void | { error: string }

export interface PermissionScope {
  id: string
  label: string
  /** Timed grants expire after this many milliseconds. */
  durationMs?: number
  /** Persistent grants such as Always. Hidden when risk is destructive. */
  persistent?: boolean
}

export interface PermissionImpact {
  id?: string
  label: string
}

export interface PermissionAllowAction {
  /** Aborts when the submitted scope changes, becomes unavailable, or the request resets. */
  signal: AbortSignal
}

export interface PermissionDenyAction {
  signal: AbortSignal
  always?: boolean
}

export interface PermissionRevokeAction {
  signal: AbortSignal
}

export interface PermissionRequestProps {
  agent: string
  title: string
  target?: ReactNode
  reason?: ReactNode
  risk?: PermissionRisk
  impacts?: readonly (string | PermissionImpact)[]
  /** How many impacts to show before the +N more control. */
  impactPreviewLimit?: number
  scopes?: readonly PermissionScope[]
  selectedScope?: string
  defaultSelectedScope?: string
  onSelectedScopeChange?: (scopeId: string) => void
  status?: PermissionStatus
  defaultStatus?: PermissionStatus
  /** Deadline for a granted timed scope. */
  expiresAt?: number | Date
  busy?: boolean
  error?: string
  disabled?: boolean
  details?: ReactNode
  /** Show an Always deny action beside Deny. */
  alwaysDeny?: boolean
  onAllow?: (
    scope: PermissionScope,
    action: PermissionAllowAction,
  ) => PermissionOutcome | Promise<PermissionOutcome>
  onDeny?: (action: PermissionDenyAction) => PermissionOutcome | Promise<PermissionOutcome>
  onRevoke?: (action: PermissionRevokeAction) => PermissionOutcome | Promise<PermissionOutcome>
  /** Retry handler for a host-provided error or an action failure handled by the host. */
  onRetry?: () => void
  onReset?: () => void
  onExpire?: () => void
  className?: string
}

type PendingAction =
  { kind: "allow"; scope: PermissionScope } | { kind: "deny"; always?: boolean } | { kind: "revoke" }

function impactLabel(impact: string | PermissionImpact) {
  return typeof impact === "string" ? impact : impact.label
}

function impactKey(impact: string | PermissionImpact, index: number) {
  return typeof impact === "string" ? impact : (impact.id ?? impact.label + index)
}

function toTimestamp(value?: number | Date) {
  if (value == null) return undefined
  const time = value instanceof Date ? value.getTime() : value
  return Number.isFinite(time) ? time : undefined
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  return hours > 0
    ? hours + ":" + String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
    : minutes + ":" + String(seconds).padStart(2, "0")
}

function matchesScope(left: PermissionScope, right?: PermissionScope) {
  return (
    right &&
    left.id === right.id &&
    left.durationMs === right.durationMs &&
    Boolean(left.persistent) === Boolean(right.persistent)
  )
}

function availableScopes(scopes: readonly PermissionScope[], risk: PermissionRisk) {
  return scopes.filter(
    ({ persistent, durationMs }) =>
      !(risk === "destructive" && persistent) &&
      (durationMs == null || (Number.isFinite(durationMs) && durationMs > 0)),
  )
}

export function PermissionRequest({
  agent,
  title,
  target,
  reason,
  risk = "medium",
  impacts = [],
  impactPreviewLimit = 3,
  scopes,
  selectedScope,
  defaultSelectedScope,
  onSelectedScopeChange,
  status,
  defaultStatus = "pending",
  expiresAt,
  busy = false,
  error,
  disabled = false,
  details,
  alwaysDeny = false,
  onAllow,
  onDeny,
  onRevoke,
  onRetry,
  onReset,
  onExpire,
  className,
}: PermissionRequestProps) {
  const { locale } = useLimoLocale()
  const copy = permissionCopy[locale]
  const titleId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const alert = useRef<HTMLParagraphElement>(null)
  const lock = useRef<AbortController | null>(null)
  const lastAttempt = useRef<PendingAction | null>(null)
  const expiredFor = useRef<number | undefined>(undefined)
  const choices = useMemo(
    () =>
      availableScopes(
        scopes ?? [
          { id: "once", label: copy.once },
          { id: "hour", label: copy.hour, durationMs: 60 * 60 * 1000 },
          { id: "always", label: copy.always, persistent: true },
        ],
        risk,
      ),
    [copy, risk, scopes],
  )
  const fallbackScope = choices[0]?.id ?? "once"
  const [internalScope, setInternalScope] = useState(defaultSelectedScope ?? fallbackScope)
  const [internalStatus, setInternalStatus] = useState<PermissionStatus>(defaultStatus)
  const [grantedScope, setGrantedScope] = useState<PermissionScope>()
  const [internalExpiry, setInternalExpiry] = useState<number>()
  const [submitting, setSubmitting] = useState<PendingAction["kind"]>()
  const [internalError, setInternalError] = useState<string>()
  const [expanded, setExpanded] = useState(false)
  const [now, setNow] = useState<number>()

  const suppliedStatus = status ?? internalStatus
  const deadline = toTimestamp(expiresAt) ?? internalExpiry
  const remaining = deadline != null && now != null ? deadline - now : undefined
  const overdue = suppliedStatus === "granted" && remaining != null && remaining <= 0
  const currentStatus = overdue ? "expired" : suppliedStatus
  const pending = currentStatus === "pending"
  const requestedScope = selectedScope ?? internalScope
  const currentScope = choices.find((scope) => scope.id === requestedScope) ?? choices[0]
  const resolvedScope =
    (grantedScope && choices.find((scope) => matchesScope(grantedScope, scope))) ??
    grantedScope ??
    currentScope
  const timedGrant = currentStatus === "granted" && deadline != null
  const locked = disabled || busy || Boolean(submitting)
  const shownError = pending || currentStatus === "granted" ? (error ?? internalError) : undefined
  const lastAction = lastAttempt.current
  const retryAction =
    error == null &&
    internalError &&
    lastAction &&
    ((lastAction.kind === "allow" && pending && matchesScope(lastAction.scope, currentScope)) ||
      (lastAction.kind === "deny" && pending && (!lastAction.always || alwaysDeny)) ||
      (lastAction.kind === "revoke" && currentStatus === "granted" && onRevoke))
      ? lastAction
      : undefined
  const visibleImpacts = expanded ? impacts : impacts.slice(0, impactPreviewLimit)
  const hiddenCount = Math.max(0, impacts.length - impactPreviewLimit)
  const destructive = risk === "destructive"
  const Icon = destructive ? ShieldAlert : Shield

  useEffect(
    () => () => {
      lock.current?.abort()
    },
    [],
  )

  useScopeLayoutEffect(() => {
    const controller = lock.current
    const action = lastAttempt.current
    if (!controller || action?.kind !== "allow" || matchesScope(action.scope, currentScope)) return

    lock.current = null
    lastAttempt.current = null
    setSubmitting(undefined)
    controller.abort()
  }, [currentScope])

  useEffect(() => {
    if (!choices.some((scope) => scope.id === requestedScope) && choices[0]) {
      if (selectedScope == null) setInternalScope(choices[0].id)
    }
  }, [choices, requestedScope, selectedScope])

  useEffect(() => {
    if (!timedGrant || deadline == null) return
    const tick = () => setNow(Date.now())
    tick()
    const clock = window.setInterval(tick, 1000)
    const expiry = window.setTimeout(tick, Math.min(Math.max(0, deadline - Date.now()), 2_147_483_647))
    return () => {
      window.clearInterval(clock)
      window.clearTimeout(expiry)
    }
  }, [deadline, timedGrant])

  useEffect(() => {
    if (!overdue) return
    if (expiredFor.current === deadline) return
    expiredFor.current = deadline
    if (status == null) setInternalStatus("expired")
    onExpire?.()
  }, [deadline, onExpire, overdue, status])

  useEffect(() => {
    const message = alert.current
    if (internalError && message && message.ownerDocument.activeElement === message.ownerDocument.body) {
      message.focus({ preventScroll: true })
    }
  }, [internalError])

  const focusHeading = useCallback(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  function chooseScope(scopeId: string) {
    if (locked || !pending) return
    if (selectedScope == null) setInternalScope(scopeId)
    onSelectedScopeChange?.(scopeId)
  }

  async function run(action: PendingAction) {
    if (lock.current || locked) return
    if (action.kind !== "revoke" && !pending) return
    if (action.kind === "allow" && !matchesScope(action.scope, currentScope)) return
    if (
      action.kind === "revoke" &&
      (currentStatus !== "granted" || (deadline != null && deadline <= Date.now()))
    )
      return

    const controller = new AbortController()
    lock.current = controller
    lastAttempt.current = action
    setSubmitting(action.kind)
    setInternalError(undefined)

    let failure: string | undefined
    try {
      let outcome: PermissionOutcome
      if (action.kind === "allow") {
        outcome = (await onAllow?.(action.scope, { signal: controller.signal })) ?? undefined
      } else if (action.kind === "deny") {
        outcome = (await onDeny?.({ signal: controller.signal, always: action.always })) ?? undefined
      } else {
        outcome = (await onRevoke?.({ signal: controller.signal })) ?? undefined
      }
      if (outcome) failure = outcome.error || copy.error
    } catch {
      failure = copy.error
    }

    if (controller.signal.aborted) return
    lock.current = null
    setSubmitting(undefined)

    if (failure) {
      setInternalError(failure)
      return
    }

    if (action.kind === "allow") {
      const grantedAt = Date.now()
      const nextExpiry = action.scope.durationMs != null ? grantedAt + action.scope.durationMs : undefined
      setGrantedScope(action.scope)
      setInternalExpiry(nextExpiry)
      setNow(grantedAt)
      expiredFor.current = undefined
      if (status == null) setInternalStatus("granted")
    } else if (action.kind === "deny") {
      if (status == null) setInternalStatus("denied")
    } else if (status == null) {
      setInternalStatus("revoked")
    }
    focusHeading()
  }

  function retry() {
    if (lock.current || locked) return
    if (onRetry) onRetry()
    else if (retryAction) void run(retryAction)
  }

  function reset() {
    lock.current?.abort()
    lock.current = null
    lastAttempt.current = null
    expiredFor.current = undefined
    setSubmitting(undefined)
    setInternalError(undefined)
    setGrantedScope(undefined)
    setInternalExpiry(undefined)
    setExpanded(false)
    if (selectedScope == null) setInternalScope(defaultSelectedScope ?? fallbackScope)
    if (status == null) setInternalStatus("pending")
    onReset?.()
  }

  const submittingLabel =
    submitting === "deny"
      ? copy.denying
      : submitting === "revoke"
        ? copy.revoking
        : submitting === "allow" || busy
          ? copy.allowing
          : ""

  return (
    <section
      className={clsx("limo-permission-request", className)}
      aria-labelledby={titleId}
      data-risk={risk}
      data-status={currentStatus}
    >
      <AdaptiveHeight contentClassName="limo-permission-layout">
        <header>
          <Icon size={18} aria-hidden />
          <div className="limo-permission-heading">
            <p className="limo-permission-agent">{agent}</p>
            <h2 id={titleId} tabIndex={-1} ref={heading}>
              {title}
            </h2>
          </div>
          <span className="limo-permission-risk" data-risk={risk}>
            {copy.risk[risk]}
          </span>
        </header>

        {pending && target != null && <p className="limo-permission-target">{target}</p>}
        {pending && reason != null && <p className="limo-permission-reason">{reason}</p>}

        {pending && impacts.length > 0 && (
          <div className="limo-permission-impacts">
            <p className="limo-permission-impacts-label">{copy.impact}</p>
            <ul>
              {visibleImpacts.map((impact, index) => (
                <li key={impactKey(impact, index)}>{impactLabel(impact)}</li>
              ))}
            </ul>
            {hiddenCount > 0 && (
              <button
                type="button"
                className="limo-permission-more"
                aria-expanded={expanded}
                disabled={locked}
                onClick={() => setExpanded((open) => !open)}
              >
                {expanded ? copy.less : copy.more(hiddenCount)}
              </button>
            )}
          </div>
        )}

        {pending && details != null && (
          <details className="limo-permission-details">
            <summary>
              <ChevronDown size={14} aria-hidden /> {copy.details}
            </summary>
            <div>{details}</div>
          </details>
        )}

        {pending && choices.length > 0 && currentScope && (
          <div className="limo-permission-scopes">
            <p id={titleId + "-scope"}>{copy.duration}</p>
            <Segmented
              aria-labelledby={titleId + "-scope"}
              options={choices.map((scope) => ({ value: scope.id, label: scope.label }))}
              value={currentScope.id}
              onValueChange={chooseScope}
              disabled={locked}
            />
          </div>
        )}

        {!pending && (
          <div className="limo-permission-grant">
            {resolvedScope && currentStatus === "granted" && (
              <span className="limo-permission-scope-badge">{resolvedScope.label}</span>
            )}
            {timedGrant && remaining != null && remaining > 0 && (
              <span className="limo-permission-countdown" aria-live="off">
                {copy.remaining(formatRemaining(remaining))}
              </span>
            )}
            {target != null && <span className="limo-permission-target">{target}</span>}
          </div>
        )}

        <div className="limo-permission-footer">
          <p
            className="limo-permission-status"
            role="status"
            data-status={pending ? undefined : currentStatus}
          >
            {submittingLabel ||
              (currentStatus === "granted"
                ? copy.allowed(resolvedScope?.label)
                : currentStatus === "pending"
                  ? ""
                  : copy[currentStatus])}
          </p>
          {shownError && (
            <p className="limo-permission-error" role="alert" tabIndex={-1} ref={alert}>
              {shownError}
            </p>
          )}
          <div className="limo-permission-actions">
            {shownError && (onRetry || retryAction) && (
              <Button
                variant="secondary"
                disabled={disabled}
                aria-disabled={locked || undefined}
                onClick={retry}
              >
                {copy.retry}
              </Button>
            )}
            {pending && alwaysDeny && (
              <Button
                variant="ghost"
                disabled={disabled}
                aria-disabled={locked || undefined}
                onClick={() => void run({ kind: "deny", always: true })}
              >
                {copy.alwaysDeny}
              </Button>
            )}
            {pending && (
              <>
                <Button
                  variant="secondary"
                  disabled={disabled}
                  aria-disabled={locked || undefined}
                  onClick={() => void run({ kind: "deny" })}
                >
                  {copy.deny}
                </Button>
                {currentScope && (
                  <Button
                    variant={destructive ? "danger" : "primary"}
                    disabled={disabled}
                    loading={busy || submitting === "allow"}
                    onClick={() => void run({ kind: "allow", scope: currentScope })}
                  >
                    {copy.allow(currentScope.label)}
                  </Button>
                )}
              </>
            )}
            {currentStatus === "granted" && onRevoke && (
              <Button
                variant="secondary"
                size="sm"
                disabled={disabled}
                loading={busy || submitting === "revoke"}
                onClick={() => void run({ kind: "revoke" })}
              >
                {copy.revoke}
              </Button>
            )}
            {!pending && currentStatus !== "granted" && onReset && (
              <Button variant="secondary" size="sm" disabled={disabled} onClick={reset}>
                {copy.reset}
              </Button>
            )}
          </div>
        </div>
      </AdaptiveHeight>
    </section>
  )
}
