"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { ChevronDown, Shield, ShieldAlert } from "lucide-react"
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Segmented } from "../controls/Segmented.js"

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
  onRetry?: () => void
  onReset?: () => void
  onExpire?: () => void
  className?: string
}

const defaultScopes: readonly PermissionScope[] = [
  { id: "once", label: "Once" },
  { id: "hour", label: "For 1 hour", durationMs: 60 * 60 * 1000 },
  { id: "always", label: "Always", persistent: true },
]

const riskLabels: Record<PermissionRisk, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
  destructive: "Destructive",
}

const defaultError = "Unable to save the permission. Try again."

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

function allowLabel(scope: PermissionScope) {
  if (scope.label === "Once") return "Allow once"
  return "Allow " + scope.label.charAt(0).toLowerCase() + scope.label.slice(1)
}

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const clock =
    hours > 0
      ? hours + ":" + String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0")
      : minutes + ":" + String(seconds).padStart(2, "0")
  return clock + " remaining"
}

function statusCopy(status: PermissionStatus, scope?: PermissionScope) {
  if (status === "granted") return scope ? "Allowed · " + scope.label : "Allowed"
  if (status === "denied") return "Denied"
  if (status === "revoked") return "Revoked"
  if (status === "expired") return "Expired"
  return ""
}

function availableScopes(scopes: readonly PermissionScope[], risk: PermissionRisk) {
  return risk === "destructive" ? scopes.filter((scope) => !scope.persistent) : scopes
}

export function PermissionRequest({
  agent,
  title,
  target,
  reason,
  risk = "medium",
  impacts = [],
  impactPreviewLimit = 3,
  scopes = defaultScopes,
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
  const titleId = useId()
  const heading = useRef<HTMLHeadingElement>(null)
  const lock = useRef<AbortController | null>(null)
  const lastAttempt = useRef<PendingAction | null>(null)
  const expiredFor = useRef<number | undefined>(undefined)
  const choices = useMemo(() => availableScopes(scopes, risk), [risk, scopes])
  const fallbackScope = choices[0]?.id ?? "once"
  const [internalScope, setInternalScope] = useState(defaultSelectedScope ?? fallbackScope)
  const [internalStatus, setInternalStatus] = useState<PermissionStatus>(defaultStatus)
  const [grantedScope, setGrantedScope] = useState<PermissionScope>()
  const [internalExpiry, setInternalExpiry] = useState<number>()
  const [submitting, setSubmitting] = useState<PendingAction["kind"]>()
  const [internalError, setInternalError] = useState<string>()
  const [expanded, setExpanded] = useState(false)
  const [now, setNow] = useState(() => Date.now())

  const currentStatus = status ?? internalStatus
  const pending = currentStatus === "pending"
  const requestedScope = selectedScope ?? internalScope
  const currentScope = choices.find((scope) => scope.id === requestedScope) ?? choices[0]
  const resolvedScope = grantedScope ?? currentScope
  const deadline = toTimestamp(expiresAt) ?? internalExpiry
  const remaining = deadline != null ? deadline - now : undefined
  const timedGrant = currentStatus === "granted" && remaining != null
  const locked = disabled || busy || Boolean(submitting)
  const shownError = pending ? (error ?? internalError) : undefined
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
    if (currentStatus !== "granted" || remaining == null || remaining > 0) return
    if (expiredFor.current === deadline) return
    expiredFor.current = deadline
    if (status == null) setInternalStatus("expired")
    onExpire?.()
  }, [currentStatus, deadline, onExpire, remaining, status])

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
    if (action.kind === "revoke" && currentStatus !== "granted") return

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
      if (outcome) failure = outcome.error || defaultError
    } catch {
      failure = defaultError
    }

    if (controller.signal.aborted) return
    lock.current = null
    setSubmitting(undefined)

    if (failure) {
      setInternalError(failure)
      return
    }

    if (action.kind === "allow") {
      const nextExpiry = action.scope.durationMs != null ? Date.now() + action.scope.durationMs : undefined
      setGrantedScope(action.scope)
      setInternalExpiry(nextExpiry)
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
    onRetry?.()
    const attempt = lastAttempt.current
    if (attempt) void run(attempt)
    else if (currentScope) void run({ kind: "allow", scope: currentScope })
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
      ? "Submitting denial…"
      : submitting === "revoke"
        ? "Revoking grant…"
        : submitting === "allow" || busy
          ? "Submitting grant…"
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
            {riskLabels[risk]}
          </span>
        </header>

        {pending && target != null && <p className="limo-permission-target">{target}</p>}
        {pending && reason != null && <p className="limo-permission-reason">{reason}</p>}

        {pending && impacts.length > 0 && (
          <div className="limo-permission-impacts">
            <p className="limo-permission-impacts-label">What will happen</p>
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
                {expanded ? "Show less" : "+" + hiddenCount + " more"}
              </button>
            )}
          </div>
        )}

        {pending && details != null && (
          <details className="limo-permission-details">
            <summary>
              <ChevronDown size={14} aria-hidden /> Review details
            </summary>
            <div>{details}</div>
          </details>
        )}

        {pending && choices.length > 0 && currentScope && (
          <div className="limo-permission-scopes">
            <p id={titleId + "-scope"}>Grant duration</p>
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
                {formatRemaining(remaining)}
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
            {pending ? submittingLabel : statusCopy(currentStatus, resolvedScope)}
          </p>
          {shownError && (
            <p className="limo-permission-error" role="alert">
              {shownError}
            </p>
          )}
          <div className="limo-permission-actions">
            {pending && shownError && (
              <Button variant="secondary" disabled={disabled} onClick={retry}>
                Retry
              </Button>
            )}
            {pending && alwaysDeny && (
              <Button
                variant="ghost"
                disabled={disabled}
                aria-disabled={locked || undefined}
                onClick={() => void run({ kind: "deny", always: true })}
              >
                Always deny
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
                  Deny
                </Button>
                {currentScope && (
                  <Button
                    variant={destructive ? "danger" : "primary"}
                    disabled={disabled}
                    loading={busy || submitting === "allow"}
                    onClick={() => void run({ kind: "allow", scope: currentScope })}
                  >
                    {allowLabel(currentScope)}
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
                Revoke
              </Button>
            )}
            {!pending && currentStatus !== "granted" && onReset && (
              <Button variant="secondary" size="sm" disabled={disabled} onClick={reset}>
                Reset
              </Button>
            )}
          </div>
        </div>
      </AdaptiveHeight>
    </section>
  )
}
