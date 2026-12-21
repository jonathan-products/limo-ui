"use client"

import { clsx } from "clsx"
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react"
import {
  useCallback,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { Button } from "../controls/actions.js"
import { Popover } from "../overlays/anchored.js"
import type { ResearchSource } from "./research.js"

interface CitationOptions {
  index?: number
  /** Override the inline citation label. */
  label?: string
  className?: string
  status?: "ready" | "loading" | "error"
  errorMessage?: ReactNode
  onRetry?: () => void
  onCancel?: () => void
  /** Receives the in-flow citation button so a preview can restore focus to it. */
  onPreview?: (source: ResearchSource, trigger: HTMLButtonElement) => void
}

export interface InlineCitationProps extends CitationOptions {
  source: ResearchSource
  sources?: never
}

export interface InlineCitationGroupProps extends CitationOptions {
  source?: never
  /** Pass an empty list while waiting for the citations to resolve. */
  sources?: readonly ResearchSource[]
}

export type CitationClaimProps = ComponentPropsWithoutRef<"span">

export function CitationClaim({ className, ...props }: CitationClaimProps) {
  return <span {...props} className={clsx("limo-citation-claim", className)} />
}

function externalCitationUrl(url?: string) {
  const target = url?.trim()
  if (!target || !/^https?:\/\//i.test(target)) return undefined
  try {
    const parsed = new URL(target)
    return parsed.username || parsed.password ? undefined : parsed
  } catch {
    return undefined
  }
}

type FocusRecovery = (removed: HTMLElement) => void

function useRecoverFocus<T extends HTMLElement>(recover: FocusRecovery) {
  const current = useRef<T | null>(null)
  return useCallback(
    (node: T | null) => {
      const previous = current.current
      if (!node && previous?.contains(previous.ownerDocument.activeElement)) recover(previous)
      current.current = node
    },
    [recover],
  )
}

function CitationNavigation({
  position,
  count,
  onStep,
  recoverFocus,
}: {
  position: number
  count: number
  onStep: (direction: -1 | 1) => void
  recoverFocus: FocusRecovery
}) {
  const ref = useRecoverFocus<HTMLDivElement>(recoverFocus)

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
    const rtl =
      event.currentTarget.ownerDocument.defaultView?.getComputedStyle(event.currentTarget).direction ===
      "rtl"
    event.preventDefault()
    onStep((event.key === "ArrowRight") !== rtl ? 1 : -1)
  }

  return (
    <div
      ref={ref}
      className="limo-citation-navigation"
      role="group"
      aria-label="Citation navigation"
      onKeyDown={navigate}
    >
      <Button size="sm" variant="ghost" iconOnly aria-label="Previous source" onClick={() => onStep(-1)}>
        <ArrowLeft size={14} aria-hidden="true" />
      </Button>
      <span role="status" className="limo-citation-count">
        Source {position + 1} / {count}
      </span>
      <Button size="sm" variant="ghost" iconOnly aria-label="Next source" onClick={() => onStep(1)}>
        <ArrowRight size={14} aria-hidden="true" />
      </Button>
    </div>
  )
}

function CitationSource({
  source,
  onPreview,
  recoverFocus,
}: {
  source: ResearchSource
  onPreview?: () => void
  recoverFocus: FocusRecovery
}) {
  const linkRef = useRecoverFocus<HTMLAnchorElement>(recoverFocus)
  const previewRef = useRecoverFocus<HTMLButtonElement>(recoverFocus)
  const url = externalCitationUrl(source.url)
  const publisher = source.publisher || url?.hostname
  return (
    <div className="limo-citation-content">
      <strong>{source.title}</strong>
      {(publisher || source.location) && (
        <p className="limo-citation-meta">
          {publisher && <span>{publisher}</span>}
          {publisher && source.location && " · "}
          {source.location && <span>{source.location}</span>}
        </p>
      )}
      {source.excerpt ? (
        <blockquote className="limo-citation-quote">{source.excerpt}</blockquote>
      ) : (
        <p className="limo-citation-meta">No quoted passage available.</p>
      )}
      {(url || onPreview) && (
        <div className="limo-citation-actions">
          {url && (
            <a
              ref={linkRef}
              className="limo-source-link"
              href={url.href}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open source <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
          {onPreview && (
            <Button
              ref={previewRef}
              size="sm"
              variant="secondary"
              aria-label={"Preview " + source.title}
              onClick={onPreview}
            >
              Preview source
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

export function InlineCitation({
  source,
  sources = source ? [source] : [],
  index,
  label,
  className,
  status = "ready",
  errorMessage,
  onRetry,
  onCancel,
  onPreview,
}: InlineCitationProps | InlineCitationGroupProps) {
  const trigger = useRef<HTMLButtonElement>(null)
  const focusAnchor = useRef<HTMLSpanElement>(null)
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(0)
  const [dir, setDir] = useState<"ltr" | "rtl">()
  const primary = sources[0]
  const count = sources.length
  const position = Math.min(selected, Math.max(0, count - 1))
  const current = sources[position]
  const text = label ?? (index === undefined ? (primary?.title ?? "Citation") : "[" + index + "]")
  const title = index === undefined ? "Citation" : "Citation " + index
  const name = label ?? (primary ? title + ": " + primary.title : title)

  const recoverFocus = useCallback((removed: HTMLElement) => {
    queueMicrotask(() => {
      const { ownerDocument } = removed
      const anchor = focusAnchor.current
      if (
        removed.isConnected ||
        ownerDocument.activeElement !== ownerDocument.body ||
        trigger.current?.getAttribute("aria-expanded") !== "true" ||
        !anchor?.isConnected
      )
        return
      anchor.focus({ preventScroll: true })
    })
  }, [])
  const cancelRef = useRecoverFocus<HTMLButtonElement>(recoverFocus)
  const retryRef = useRecoverFocus<HTMLButtonElement>(recoverFocus)

  function changeOpen(next: boolean) {
    if (next) {
      setSelected(0)
      const node = trigger.current
      const direction = node?.ownerDocument.defaultView?.getComputedStyle(node).direction
      setDir(direction === "rtl" ? "rtl" : "ltr")
    }
    setOpen(next)
  }

  function step(direction: -1 | 1) {
    setSelected((previous) => (Math.min(previous, count - 1) + direction + count) % count)
  }

  function cancel() {
    setOpen(false)
    onCancel?.()
  }

  function preview() {
    if (!current || !trigger.current || !onPreview) return
    setOpen(false)
    onPreview(current, trigger.current)
  }

  return (
    <Popover
      open={open}
      onOpenChange={changeOpen}
      title={
        <span ref={focusAnchor} tabIndex={-1}>
          Citation sources
        </span>
      }
      className="limo-citation-popover"
      align="start"
      dir={dir}
      trigger={
        <button
          type="button"
          ref={trigger}
          className={clsx("limo-inline-citation", className)}
          aria-label={count > 1 ? name + ", " + count + " sources" : name}
          data-status={status}
        >
          {text}
          {count > 1 && <span aria-hidden="true">+{count - 1}</span>}
        </button>
      }
    >
      {status === "loading" ? (
        <div className="limo-citation-content">
          <p role="status" className="limo-citation-meta">
            Finding citation sources…
          </p>
          {onCancel && (
            <Button size="sm" variant="secondary" ref={cancelRef} onClick={cancel}>
              Cancel
            </Button>
          )}
        </div>
      ) : status === "error" ? (
        <div className="limo-citation-content">
          <div role="alert">{errorMessage ?? "Unable to find the citation source."}</div>
          {onRetry && (
            <Button size="sm" variant="secondary" ref={retryRef} onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      ) : current ? (
        <>
          {count > 1 && (
            <CitationNavigation
              position={position}
              count={count}
              onStep={step}
              recoverFocus={recoverFocus}
            />
          )}
          <CitationSource source={current} onPreview={onPreview && preview} recoverFocus={recoverFocus} />
        </>
      ) : (
        <p className="limo-citation-meta">No citation sources available.</p>
      )}
    </Popover>
  )
}
