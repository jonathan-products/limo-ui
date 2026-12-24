"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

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

const en = {
  title: "Approval inbox",
  pending: "Pending",
  reviewed: "Reviewed",
  all: "All",
  approved: "Approved",
  approvedEdits: "Approved with edits",
  rejected: "Rejected",
  noMatch: "No matching requests",
  noPending: "No pending requests",
  noReviewed: "No reviewed requests",
  noRequests: "No requests",
  saving: "A decision for this request is already being saved.",
  saved: "The decision was saved. Waiting for the inbox to update.",
  status: "Request status",
  search: "Search approval requests",
  placeholder: "Search requests…",
  requests: "Approval requests",
}
const messages = {
  en,
  "zh-CN": {
    title: "审批收件箱",
    pending: "待审批",
    reviewed: "已审查",
    all: "全部",
    approved: "已批准",
    approvedEdits: "已批准（含修改）",
    rejected: "已拒绝",
    noMatch: "没有匹配的请求",
    noPending: "暂无待审批请求",
    noReviewed: "暂无已审查请求",
    noRequests: "暂无请求",
    saving: "正在保存此请求的决定。",
    saved: "决定已保存，正在等待收件箱更新。",
    status: "请求状态",
    search: "搜索审批请求",
    placeholder: "搜索请求…",
    requests: "审批请求",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface ApprovalInboxRequest extends ToolApprovalRequest {
  requester?: string
  /** Stable alternate search terms, such as titles in other supported languages. */
  searchAliases?: readonly string[]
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

function decisionLabel(copy: typeof en, decision?: ToolApprovalDecision, edited?: boolean) {
  if (decision === "approve") return edited ? copy.approvedEdits : copy.approved
  if (decision === "reject") return copy.rejected
  return copy.pending
}

function matches(request: ApprovalInboxRequest, filter: Filter, query: string) {
  if (filter === "pending" && request.decision) return false
  if (filter === "reviewed" && !request.decision) return false
  return [request.tool, request.requester, request.summary, ...(request.searchAliases ?? [])].some((text) =>
    text?.toLocaleLowerCase().includes(query),
  )
}

function resultLabel(count: number, filter: Filter, query: string, locale: LimoLocale) {
  const copy = messages[locale]
  if (count > 0)
    return locale === "zh-CN" ? count + " 个请求" : count === 1 ? "1 request" : count + " requests"
  if (query) return copy.noMatch
  if (filter === "pending") return copy.noPending
  if (filter === "reviewed") return copy.noReviewed
  return copy.noRequests
}

function useDecisionGuard(
  requests: readonly ApprovalInboxRequest[],
  onDecision: ApprovalInboxProps["onDecision"],
): ApprovalInboxProps["onDecision"] {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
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
    if (attempt?.phase === "pending") return { error: copy.saving }
    if (attempt?.phase === "saved") return { error: copy.saved }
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
  const { locale } = useLimoLocale()
  const ref = useRestoreOnRemoval<HTMLButtonElement>(restoreFocus)
  return (
    <li>
      <button type="button" ref={ref} aria-pressed={selected} onClick={() => onSelect(request.id)}>
        <span>
          <strong>{request.tool}</strong>
          {request.requester && <small>{request.requester}</small>}
        </span>
        <span className="limo-approval-inbox-state" data-decision={request.decision}>
          {decisionLabel(messages[locale], request.decision, request.resolvedEdited)}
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

export function ApprovalInbox({ title, requests, onDecision, className }: ApprovalInboxProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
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
      <h2 id={titleId}>{title === undefined ? copy.title : title}</h2>
      <div className="limo-approval-inbox-content">
        <div className="limo-approval-inbox-queue">
          <div className="limo-approval-inbox-filters" role="group" aria-label={copy.status}>
            {filters.map(({ value }) => (
              <Button
                key={value}
                variant={value === filter ? "secondary" : "ghost"}
                size="sm"
                aria-pressed={value === filter}
                onClick={() => setFilter(value)}
              >
                {copy[value]} {counts[value]}
              </Button>
            ))}
          </div>
          <Input
            ref={search}
            type="search"
            aria-label={copy.search}
            placeholder={copy.placeholder}
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
          <p role="status" className="limo-approval-inbox-count">
            {resultLabel(visible.length, filter, term, locale)}
          </p>
          <AdaptiveHeight>
            {!!visible.length && (
              <ul ref={list} role="list" aria-label={copy.requests} className="limo-approval-inbox-list">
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
