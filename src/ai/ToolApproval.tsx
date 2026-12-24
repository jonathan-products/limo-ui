"use client"

import { useLimoLocale } from "../locale.js"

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
  /** Optionally format host-supplied error codes for display; built-in errors are unaffected. */
  formatError?: (error: string) => string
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
  | { phase: "error"; message?: string }

const approvalCopyEn = {
  low: "Low risk",
  medium: "Medium risk",
  high: "High risk",
  error: "Unable to submit the decision. Try again.",
  approvedEdits: "Request approved with edits",
  approved: "Request approved",
  rejected: "Request rejected",
  submittingReject: "Submitting rejection…",
  submittingEdited: "Submitting edited approval…",
  submitting: "Submitting approval…",
  awaiting: "Awaiting decision",
  details: "Review details",
  reject: "Reject",
  approveEdits: "Approve edits",
  approve: "Approve",
}
const approvalCopy = {
  en: approvalCopyEn,
  "zh-CN": {
    low: "低风险",
    medium: "中风险",
    high: "高风险",
    error: "无法提交决定，请重试。",
    approvedEdits: "请求已批准（含修改）",
    approved: "请求已批准",
    rejected: "请求已拒绝",
    submittingReject: "正在提交拒绝…",
    submittingEdited: "正在提交含修改的批准…",
    submitting: "正在提交批准…",
    awaiting: "等待决定",
    details: "审查详情",
    reject: "拒绝",
    approveEdits: "批准修改",
    approve: "批准",
  },
} satisfies Record<"en" | "zh-CN", Record<keyof typeof approvalCopyEn, string>>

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

    let error: { message?: string } | undefined
    try {
      const outcome = await onDecision({
        requestId: request.id,
        decision,
        signal: controller.signal,
        ...snapshot,
      })
      if (outcome) error = { message: outcome.error || undefined }
    } catch {
      error = {}
    }
    if (controller.signal.aborted) return
    if (error) {
      active.current = null
      setState({ phase: "error", message: error.message })
      return
    }
    active.current = "resolved"
    setState({ phase: "resolved", decision, ...snapshot })
  }

  return { state, submit }
}

function statusText(
  copy: typeof approvalCopyEn,
  state: ApprovalState,
  decision?: ToolApprovalDecision,
  edited?: boolean,
) {
  if (decision === "approve") return edited ? copy.approvedEdits : copy.approved
  if (decision === "reject") return copy.rejected
  if (state.phase === "submitting") {
    if (state.decision === "reject") return copy.submittingReject
    return state.edited ? copy.submittingEdited : copy.submitting
  }
  return state.phase === "error" ? "" : copy.awaiting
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
  const { locale } = useLimoLocale()
  const copy = approvalCopy[locale]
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
  const error =
    !decision && state.phase === "error"
      ? state.message
        ? props.formatError?.(state.message) || state.message
        : copy.error
      : undefined

  return (
    <section className={clsx("limo-tool-approval", className)} aria-labelledby={titleId}>
      <AdaptiveHeight contentClassName="limo-tool-layout">
        <header>
          <ShieldCheck size={18} aria-hidden />
          <h2 id={titleId} tabIndex={-1} ref={heading}>
            {request.tool}
          </h2>
          <span className="limo-tool-approval-risk" data-risk={request.risk}>
            {copy[request.risk]}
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
              <ChevronDown size={14} aria-hidden /> {copy.details}
            </summary>
            <div>{request.details}</div>
          </details>
        )}
        <div className="limo-tool-approval-footer">
          <p className="limo-tool-approval-status" role="status" data-decision={decision}>
            {statusText(copy, state, decision, edited)}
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
                {copy.reject}
              </Button>
              <Button
                disabled={disabled}
                aria-disabled={working || undefined}
                onClick={() => void submit("approve", fields.length ? editor.prepare : undefined)}
              >
                {editor.dirty ? copy.approveEdits : copy.approve}
              </Button>
            </div>
          )}
        </div>
      </AdaptiveHeight>
    </section>
  )
}
