"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react"
import { clsx } from "clsx"
import { ChevronDown, ShieldCheck } from "lucide-react"
import { Button } from "../controls/actions.js"

export type ToolApprovalDecision = "approve" | "reject"
export type ToolApprovalRisk = "low" | "medium" | "high"

export interface ToolApprovalRequest {
  /** A different ID starts a new review and aborts the previous handler's signal. */
  id: string
  tool: string
  risk: ToolApprovalRisk
  summary?: string
  details?: ReactNode
}

export interface ToolApprovalAction {
  requestId: string
  decision: ToolApprovalDecision
  /** Cooperatively cancels a pending handler when its request is removed or replaced. */
  signal: AbortSignal
}

/** A safe error message from the host, or void when the decision was saved. */
export type ToolApprovalOutcome = void | { error: string }

export interface ToolApprovalProps {
  request: ToolApprovalRequest
  /** Validate authorization and persist the decision in your application. */
  onDecision: (action: ToolApprovalAction) => ToolApprovalOutcome | Promise<ToolApprovalOutcome>
  /** Apply a decision from the host. A different request ID starts a fresh review. */
  resolvedDecision?: ToolApprovalDecision
  disabled?: boolean
  className?: string
}

type ApprovalState =
  | { phase: "awaiting" }
  | { phase: "submitting" | "resolved"; decision: ToolApprovalDecision }
  | { phase: "error"; message: string }

const riskLabels: Record<ToolApprovalRisk, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
}
const defaultError = "Unable to submit the decision. Try again."

function useApprovalDecision({ request, disabled, resolvedDecision, onDecision }: ToolApprovalProps) {
  const [state, setState] = useState<ApprovalState>({ phase: "awaiting" })
  const active = useRef<AbortController | "resolved" | null>(null)
  useEffect(
    () => () => {
      const current = active.current
      if (current && current !== "resolved") current.abort()
    },
    [],
  )
  useEffect(() => {
    if (!resolvedDecision) return
    const current = active.current
    active.current = "resolved"
    if (current && current !== "resolved") current.abort()
    setState({ phase: "resolved", decision: resolvedDecision })
  }, [resolvedDecision])

  async function submit(decision: ToolApprovalDecision) {
    if (active.current || disabled || resolvedDecision) return
    const controller = new AbortController()
    active.current = controller
    setState({ phase: "submitting", decision })

    let error: string | undefined
    try {
      const outcome = await onDecision({ requestId: request.id, decision, signal: controller.signal })
      if (outcome) error = outcome.error || defaultError
    } catch {
      error = defaultError
    }
    if (controller.signal.aborted) return
    if (error) {
      active.current = null
      setState({ phase: "error", message: error })
      return
    }
    active.current = "resolved"
    setState({ phase: "resolved", decision })
  }

  return { state, submit }
}

function statusText(state: ApprovalState, decision?: ToolApprovalDecision) {
  if (decision) return decision === "approve" ? "Request approved" : "Request rejected"
  if (state.phase === "submitting") {
    return state.decision === "approve" ? "Submitting approval…" : "Submitting rejection…"
  }
  return state.phase === "error" ? "" : "Awaiting decision"
}

export function ToolApproval(props: ToolApprovalProps) {
  return <ApprovalCard key={props.request.id} {...props} />
}

function ApprovalCard(props: ToolApprovalProps) {
  const { request, disabled, className, resolvedDecision } = props
  const heading = useRef<HTMLHeadingElement>(null)
  const actions = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const { state, submit } = useApprovalDecision(props)
  const setActions = useCallback((node: HTMLDivElement | null) => {
    // Transfer focus just before the decision controls are removed.
    if (!node && actions.current?.contains(actions.current.ownerDocument.activeElement)) {
      heading.current?.focus({ preventScroll: true })
    }
    actions.current = node
  }, [])
  const decision = resolvedDecision ?? (state.phase === "resolved" ? state.decision : undefined)
  const working = state.phase === "submitting"
  const error = !decision && state.phase === "error" ? state.message : undefined

  return (
    <section className={clsx("limo-tool-approval", className)} aria-labelledby={titleId}>
      <AdaptiveHeight contentClassName="limo-tool-layout">
        <header>
          <ShieldCheck size={18} aria-hidden />
          <h2 id={titleId} tabIndex={-1} ref={heading}>
            {request.tool}
          </h2>
          <span className="limo-tool-approval-risk" data-risk={request.risk}>
            {riskLabels[request.risk]}
          </span>
        </header>
        {request.summary && <p className="limo-tool-approval-summary">{request.summary}</p>}
        {request.details != null && (
          <details className="limo-tool-approval-details">
            <summary>
              <ChevronDown size={14} aria-hidden /> Review details
            </summary>
            <div>{request.details}</div>
          </details>
        )}
        <div className="limo-tool-approval-footer">
          <p className="limo-tool-approval-status" role="status" data-decision={decision}>
            {statusText(state, decision)}
          </p>
          {error && (
            <p className="limo-tool-approval-error" role="alert">
              {error}
            </p>
          )}
          {!decision && (
            <div className="limo-tool-approval-actions" ref={setActions}>
              <Button
                variant="secondary"
                disabled={disabled}
                aria-disabled={working || undefined}
                onClick={() => void submit("reject")}
              >
                Reject
              </Button>
              <Button
                disabled={disabled}
                aria-disabled={working || undefined}
                onClick={() => void submit("approve")}
              >
                Approve
              </Button>
            </div>
          )}
        </div>
      </AdaptiveHeight>
    </section>
  )
}
