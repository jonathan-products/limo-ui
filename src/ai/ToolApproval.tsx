"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react"
import { clsx } from "clsx"
import { ChevronDown, ShieldCheck } from "lucide-react"
import { Button } from "../controls/actions.js"
import {
  ToolApprovalArgumentFields,
  useApprovalArguments,
  type ArgumentSubmission,
  type ToolApprovalArgument,
  type ToolApprovalArguments,
} from "./ToolApprovalArguments.js"

export type {
  ToolApprovalArgument,
  ToolApprovalArguments,
  ToolApprovalArgumentValue,
} from "./ToolApprovalArguments.js"

export type ToolApprovalDecision = "approve" | "reject"
export type ToolApprovalRisk = "low" | "medium" | "high"

export interface ToolApprovalRequest {
  /** A different ID starts a new review and aborts the previous handler's signal. */
  id: string
  tool: string
  risk: ToolApprovalRisk
  summary?: string
  details?: ReactNode
  /** Let reviewers edit the supplied primitive arguments before approving. */
  allowEdit?: boolean
  arguments?: readonly ToolApprovalArgument[]
}

export interface ToolApprovalAction {
  requestId: string
  decision: ToolApprovalDecision
  /** Cooperatively cancels a pending handler when its request is removed or replaced. */
  signal: AbortSignal
  /** The complete snapshot after local validation, for opted-in approvals only. */
  arguments?: ToolApprovalArguments
  edited?: boolean
}

/** A safe error message from the host, or void when the decision was saved. */
export type ToolApprovalOutcome = void | { error: string }

export interface ToolApprovalProps {
  request: ToolApprovalRequest
  /** Validate authorization and persist the decision in your application. */
  onDecision: (action: ToolApprovalAction) => ToolApprovalOutcome | Promise<ToolApprovalOutcome>
  /** Apply a decision from the host. A different request ID starts a fresh review. */
  resolvedDecision?: ToolApprovalDecision
  /** Pass the persisted arguments when displaying a decision supplied by the host. */
  resolvedArguments?: ToolApprovalArguments
  resolvedEdited?: boolean
  disabled?: boolean
  className?: string
}

type ApprovalState =
  | { phase: "awaiting" }
  | {
      phase: "submitting" | "resolved"
      decision: ToolApprovalDecision
      arguments?: ToolApprovalArguments
      edited?: boolean
    }
  | { phase: "error"; message: string }

const riskLabels: Record<ToolApprovalRisk, string> = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
}
const defaultError = "Unable to submit the decision. Try again."

function useApprovalDecision({
  request,
  disabled,
  resolvedDecision,
  resolvedArguments,
  resolvedEdited,
  onDecision,
}: ToolApprovalProps) {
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
    setState({
      phase: "resolved",
      decision: resolvedDecision,
      arguments: resolvedArguments,
      edited: resolvedEdited,
    })
  }, [resolvedDecision, resolvedArguments, resolvedEdited])

  async function submit(decision: ToolApprovalDecision, prepare?: () => ArgumentSubmission | false) {
    if (active.current || disabled || resolvedDecision) return
    const controller = new AbortController()
    active.current = controller
    const snapshot = prepare?.()
    if (snapshot === false) {
      active.current = null
      return
    }
    setState({ phase: "submitting", decision, ...snapshot })

    let error: string | undefined
    try {
      const outcome = await onDecision({
        requestId: request.id,
        decision,
        signal: controller.signal,
        ...snapshot,
      })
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
    setState({ phase: "resolved", decision, ...snapshot })
  }

  return { state, submit }
}

function statusText(state: ApprovalState, decision?: ToolApprovalDecision, edited?: boolean) {
  if (decision === "approve") return edited ? "Request approved with edits" : "Request approved"
  if (decision === "reject") return "Request rejected"
  if (state.phase === "submitting") {
    if (state.decision === "reject") return "Submitting rejection…"
    return state.edited ? "Submitting edited approval…" : "Submitting approval…"
  }
  return state.phase === "error" ? "" : "Awaiting decision"
}

export function ToolApproval(props: ToolApprovalProps) {
  return <ApprovalCard key={props.request.id} {...props} />
}

function useFocusOnRemoval(heading: RefObject<HTMLHeadingElement | null>) {
  const previous = useRef<HTMLDivElement | null>(null)
  return useCallback(
    (node: HTMLDivElement | null) => {
      if (!node && previous.current?.contains(previous.current.ownerDocument.activeElement)) {
        heading.current?.focus({ preventScroll: true })
      }
      previous.current = node
    },
    [heading],
  )
}

function ApprovalCard(props: ToolApprovalProps) {
  const { request, disabled, className, resolvedDecision, resolvedArguments, resolvedEdited } = props
  const heading = useRef<HTMLHeadingElement>(null)
  const titleId = useId()
  const fields = request.allowEdit ? (request.arguments ?? []) : []
  const editor = useApprovalArguments(fields)
  const { state, submit } = useApprovalDecision(props)
  const setActions = useFocusOnRemoval(heading)
  const setFields = useFocusOnRemoval(heading)
  const resolved = state.phase === "resolved" ? state : undefined
  const decision = resolvedDecision ?? resolved?.decision
  const approved =
    decision === "approve" ? (resolvedDecision ? resolvedArguments : resolved?.arguments) : undefined
  const edited = resolvedDecision ? resolvedEdited : resolved?.edited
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
        {fields.length > 0 && (
          <ToolApprovalArgumentFields
            key={decision ?? "pending"}
            fields={fields}
            editor={editor}
            readOnly={Boolean(decision)}
            disabled={Boolean(disabled || working)}
            approved={approved}
            contentRef={setFields}
          />
        )}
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
            {statusText(state, decision, edited)}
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
                onClick={() => void submit("approve", fields.length ? editor.prepare : undefined)}
              >
                {editor.dirty ? "Approve edits" : "Approve"}
              </Button>
            </div>
          )}
        </div>
      </AdaptiveHeight>
    </section>
  )
}
