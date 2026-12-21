"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useRowSelection } from "../useRowSelection.js"

import { clsx } from "clsx"
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import {
  ToolApproval,
  type ToolApprovalArguments,
  type ToolApprovalDecision,
  type ToolApprovalProps,
  type ToolApprovalRequest,
} from "./ToolApproval.js"

export interface ApprovalInboxRequest extends ToolApprovalRequest {
  requester?: string
  /** The decision recorded by the host. Omit for an open request. */
  decision?: ToolApprovalDecision
  /** The original proposal remains in arguments. Save the approved snapshot separately. */
  resolvedArguments?: ToolApprovalArguments
  resolvedEdited?: boolean
}

export interface ApprovalInboxProps {
  title?: ReactNode
  requests: readonly ApprovalInboxRequest[]
  /** Save the decision and reflect the recorded outcome in requests. */
  onDecision: ToolApprovalProps["onDecision"]
  className?: string
}

const filters = [
  { value: "pending", label: "Pending" },
  { value: "reviewed", label: "Reviewed" },
  { value: "all", label: "All" },
] as const
type Filter = (typeof filters)[number]["value"]
type FocusRecovery = (removed: HTMLElement) => void
type DecisionAttempt = { phase: "pending" | "saved" }

function decisionLabel(decision?: ToolApprovalDecision, edited?: boolean) {
  if (decision === "approve") return edited ? "Approved with edits" : "Approved"
  if (decision === "reject") return "Rejected"
  return "Pending"
}

function matches(request: ApprovalInboxRequest, filter: Filter, query: string) {
  if (filter === "pending" && request.decision) return false
  if (filter === "reviewed" && !request.decision) return false
  return [request.tool, request.requester, request.summary].some((text) =>
    text?.toLocaleLowerCase().includes(query),
  )
}

function resultLabel(count: number, filter: Filter, query: string) {
  if (count > 0) return count === 1 ? "1 request" : count + " requests"
  if (query) return "No matching requests"
  if (filter === "pending") return "No pending requests"
  if (filter === "reviewed") return "No reviewed requests"
  return "No requests"
}

function useDecisionGuard(
  requests: readonly ApprovalInboxRequest[],
  onDecision: ApprovalInboxProps["onDecision"],
): ApprovalInboxProps["onDecision"] {
  const pending = useMemo(
    () => new Set(requests.filter(({ decision }) => !decision).map(({ id }) => id)),
    [requests],
  )
  const currentPending = useRef(pending)
  const attempts = useRef(new Map<string, DecisionAttempt>())
  useEffect(() => {
    currentPending.current = pending
    for (const id of attempts.current.keys()) {
      if (!pending.has(id)) attempts.current.delete(id)
    }
  }, [pending])

  return async (action) => {
    const { requestId } = action
    const attempt = attempts.current.get(requestId)
    if (attempt?.phase === "pending")
      return { error: "A decision for this request is already being saved." }
    if (attempt?.phase === "saved")
      return { error: "The decision was saved. Waiting for the inbox to update." }
    const owned: DecisionAttempt = { phase: "pending" }
    attempts.current.set(requestId, owned)
    let saved = false
    try {
      const outcome = await onDecision(action)
      saved = outcome === undefined
      return outcome
    } finally {
      // A reviewed or removed request can reopen with a new decision in flight.
      if (attempts.current.get(requestId) === owned) {
        if (saved && currentPending.current.has(requestId)) {
          attempts.current.set(requestId, { phase: "saved" })
        } else {
          attempts.current.delete(requestId)
        }
      }
    }
  }
}

function useRestoreOnRemoval<T extends HTMLElement>(restoreFocus: FocusRecovery) {
  const current = useRef<T | null>(null)
  return useCallback(
    (node: T | null) => {
      const previous = current.current
      if (!node && previous?.contains(previous.ownerDocument.activeElement)) restoreFocus(previous)
      current.current = node
    },
    [restoreFocus],
  )
}

function RequestRow({
  request,
  selected,
  onSelect,
  restoreFocus,
}: {
  request: ApprovalInboxRequest
  selected: boolean
  onSelect: (id: string) => void
  restoreFocus: FocusRecovery
}) {
  const ref = useRestoreOnRemoval<HTMLButtonElement>(restoreFocus)
  return (
    <li>
      <button type="button" ref={ref} aria-pressed={selected} onClick={() => onSelect(request.id)}>
        <span>
          <strong>{request.tool}</strong>
          {request.requester && <small>{request.requester}</small>}
        </span>
        <span className="limo-approval-inbox-state" data-decision={request.decision}>
          {decisionLabel(request.decision, request.resolvedEdited)}
        </span>
      </button>
    </li>
  )
}

function RequestDetail({
  request,
  onDecision,
  restoreFocus,
}: {
  request: ApprovalInboxRequest
  onDecision: ApprovalInboxProps["onDecision"]
  restoreFocus: FocusRecovery
}) {
  const ref = useRestoreOnRemoval<HTMLDivElement>(restoreFocus)
  return (
    <div className="limo-approval-inbox-detail" ref={ref}>
      <ToolApproval
        request={request}
        onDecision={onDecision}
        resolvedDecision={request.decision}
        resolvedArguments={request.resolvedArguments}
        resolvedEdited={request.resolvedEdited}
      />
    </div>
  )
}

export function ApprovalInbox({
  title = "Approval inbox",
  requests,
  onDecision,
  className,
}: ApprovalInboxProps) {
  const titleId = useId()
  const search = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<Filter>("pending")
  const [selectedId, setSelectedId] = useState<string>()
  const submit = useDecisionGuard(requests, onDecision)
  const term = query.toLocaleLowerCase().trim()
  const visible = useMemo(
    () => requests.filter((request) => matches(request, filter, term)),
    [requests, filter, term],
  )
  const selected = visible.find(({ id }) => id === selectedId) ?? visible[0]
  useRowSelection(list, 'button[aria-pressed="true"]', selected?.id, visible)
  const reviewed = requests.filter(({ decision }) => decision).length
  const counts = { pending: requests.length - reviewed, reviewed, all: requests.length }

  const restoreFocus = useCallback((removed: HTMLElement) => {
    queueMicrotask(() => {
      const { ownerDocument } = removed
      if (removed.isConnected || ownerDocument.activeElement !== ownerDocument.body) return
      const activeRow = list.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      const target = activeRow ?? search.current
      target?.focus()
    })
  }, [])

  return (
    <section className={clsx("limo-approval-inbox", className)} aria-labelledby={titleId}>
      <h2 id={titleId}>{title}</h2>
      <div className="limo-approval-inbox-content">
        <div className="limo-approval-inbox-queue">
          <div className="limo-approval-inbox-filters" role="group" aria-label="Request status">
            {filters.map(({ value, label }) => (
              <Button
                key={value}
                variant={value === filter ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={value === filter}
                onClick={() => setFilter(value)}
              >
                {label} {counts[value]}
              </Button>
            ))}
          </div>
          <Input
            ref={search}
            type="search"
            aria-label="Search approval requests"
            placeholder="Search requests…"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
          <p role="status" className="limo-approval-inbox-count">
            {resultLabel(visible.length, filter, term)}
          </p>
          <AdaptiveHeight>
            {!!visible.length && (
              <ul
                ref={list}
                role="list"
                aria-label="Approval requests"
                className="limo-approval-inbox-list"
              >
                {visible.map((request) => (
                  <RequestRow
                    key={request.id}
                    request={request}
                    selected={request === selected}
                    onSelect={setSelectedId}
                    restoreFocus={restoreFocus}
                  />
                ))}
              </ul>
            )}
          </AdaptiveHeight>
        </div>
        <AdaptiveHeight className="limo-approval-inspector">
          {selected && (
            <RequestDetail
              key={selected.id + (selected.decision ? ":reviewed" : ":pending")}
              request={selected}
              onDecision={submit}
              restoreFocus={restoreFocus}
            />
          )}
        </AdaptiveHeight>
      </div>
    </section>
  )
}
