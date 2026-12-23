"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { useRef, useState, type ReactNode } from "react"
import { CodeBlock, DiffViewer } from "../applications/files-edit.js"
import { Button } from "../controls/actions.js"
import { Badge, type Tone } from "../controls/status.js"
import { useRowSelection } from "../useRowSelection.js"
import { GeneratedImageReveal } from "./artifacts-images.js"

export * from "./artifacts-images.js"
export * from "./artifacts-structured.js"

const artifactCopy = {
  en: {
    noArtifacts: "No artifacts yet.",
    artifact: "Artifact",
    noVersions: "No versions yet.",
    current: "Current",
    restore: (title: string) => "Restore " + title,
    noEdits: "No suggested edits.",
    accepted: "Accepted",
    rejected: "Rejected",
    pending: "Pending",
    changes: (title: string) => title + " changes",
    accept: "Accept",
    reject: "Reject",
    reset: "Reset decision",
    acceptLabel: (title: string) => "Accept " + title,
    rejectLabel: (title: string) => "Reject " + title,
    resetLabel: (title: string) => "Reset " + title,
  },
  "zh-CN": {
    noArtifacts: "暂无制品。",
    artifact: "制品",
    noVersions: "暂无版本。",
    current: "当前版本",
    restore: (title: string) => "恢复 " + title,
    noEdits: "暂无修改建议。",
    accepted: "已接受",
    rejected: "已拒绝",
    pending: "待处理",
    changes: (title: string) => title + " 的修改",
    accept: "接受",
    reject: "拒绝",
    reset: "重置决策",
    acceptLabel: (title: string) => "接受 " + title,
    rejectLabel: (title: string) => "拒绝 " + title,
    resetLabel: (title: string) => "重置 " + title,
  },
} satisfies Record<
  LimoLocale,
  {
    noArtifacts: string
    artifact: string
    noVersions: string
    current: string
    restore: (title: string) => string
    noEdits: string
    accepted: string
    rejected: string
    pending: string
    changes: (title: string) => string
    accept: string
    reject: string
    reset: string
    acceptLabel: (title: string) => string
    rejectLabel: (title: string) => string
    resetLabel: (title: string) => string
  }
>

function useArtifactCopy() {
  const { locale } = useLimoLocale()
  return artifactCopy[locale]
}

interface ArtifactMetadata {
  id: string
  title: string
}

export type ArtifactRecord = ArtifactMetadata &
  (
    | { kind: "text"; content: string }
    | { kind: "code"; content: string; language?: string; filename?: string }
    | { kind: "image"; src: string; alt: string }
  )

export interface ArtifactPanelProps {
  label: string
  artifacts: readonly ArtifactRecord[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  actions?: (artifact: ArtifactRecord) => ReactNode
  emptyMessage?: ReactNode
  className?: string
}

function artifactBody(artifact: ArtifactRecord) {
  switch (artifact.kind) {
    case "code":
      return <CodeBlock code={artifact.content} filename={artifact.filename} language={artifact.language} />
    case "image":
      return <GeneratedImageReveal alt={artifact.alt} src={artifact.src} status="ready" />
    case "text":
      return (
        <pre className="limo-artifact-text" tabIndex={0} aria-label={artifact.title}>
          {artifact.content}
        </pre>
      )
  }
}

export function ArtifactPanel({
  label,
  artifacts,
  value,
  defaultValue,
  onValueChange,
  actions,
  emptyMessage,
  className,
}: ArtifactPanelProps) {
  const copy = useArtifactCopy()
  const [local, setLocal] = useState(defaultValue)
  const shown = artifacts.find((artifact) => artifact.id === (value ?? local)) ?? artifacts[0]
  const panel = (
    <section className={clsx("limo-artifact-panel", className)} aria-label={label}>
      {shown ? (
        <>
          <div className="limo-artifact-toolbar">
            <select
              className="limo-artifact-select"
              aria-label={copy.artifact}
              value={shown.id}
              onChange={(event) => {
                const id = event.currentTarget.value
                if (value === undefined) setLocal(id)
                onValueChange?.(id)
              }}
            >
              {artifacts.map((artifact) => (
                <option key={artifact.id} value={artifact.id}>
                  {artifact.title}
                </option>
              ))}
            </select>
            {actions?.(shown)}
          </div>
          {artifactBody(shown)}
        </>
      ) : (
        <div role="status">{emptyMessage === undefined ? copy.noArtifacts : emptyMessage}</div>
      )}
    </section>
  )
  return <AdaptiveHeight>{panel}</AdaptiveHeight>
}

export interface ArtifactVersion {
  id: string
  title: string
  timestamp: string
  dateTime?: string
  body: ReactNode
}

export interface ArtifactVersionHistoryProps {
  label: string
  versions: readonly ArtifactVersion[]
  currentId?: string
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  onRestore?: (id: string) => void
  emptyMessage?: ReactNode
  className?: string
}

export function ArtifactVersionHistory({
  label,
  versions,
  currentId = versions[0]?.id,
  value,
  defaultValue,
  onValueChange,
  onRestore,
  emptyMessage,
  className,
}: ArtifactVersionHistoryProps) {
  const copy = useArtifactCopy()
  const [local, setLocal] = useState(defaultValue)
  const shown = versions.find((version) => version.id === (value ?? local ?? currentId)) ?? versions[0]
  const list = useRef<HTMLUListElement>(null)
  useRowSelection(list, '.limo-button[aria-pressed="true"]', shown?.id, versions)
  const history = (
    <section className={clsx("limo-artifact-history", className)} aria-label={label}>
      {shown ? (
        <>
          <ul ref={list} className="limo-version-options">
            {versions.map((version) => (
              <li key={version.id}>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={version.title}
                  aria-pressed={shown.id === version.id}
                  onClick={() => {
                    if (shown.id === version.id) return
                    if (value === undefined) setLocal(version.id)
                    onValueChange?.(version.id)
                  }}
                >
                  <span>{version.title}</span>
                  <time dateTime={version.dateTime}>{version.timestamp}</time>
                  {currentId === version.id && <Badge>{copy.current}</Badge>}
                </Button>
              </li>
            ))}
          </ul>
          <div className="limo-version-body">{shown.body}</div>
          {onRestore && shown.id !== currentId && (
            <Button variant="secondary" size="sm" onClick={() => onRestore(shown.id)}>
              {copy.restore(shown.title)}
            </Button>
          )}
        </>
      ) : (
        <div role="status">{emptyMessage === undefined ? copy.noVersions : emptyMessage}</div>
      )}
    </section>
  )
  return <AdaptiveHeight>{history}</AdaptiveHeight>
}

export type SuggestedEditDecision = "pending" | "accepted" | "rejected"

export interface SuggestedEdit {
  id: string
  title: string
  before: string
  after: string
  description?: ReactNode
}

export interface SuggestedEditReviewProps {
  label: string
  edits: readonly SuggestedEdit[]
  decisions?: Readonly<Record<string, SuggestedEditDecision>>
  defaultDecisions?: Readonly<Record<string, SuggestedEditDecision>>
  onDecisionChange?: (id: string, decision: SuggestedEditDecision) => void
  emptyMessage?: ReactNode
  className?: string
}

const decisionsDisplay = {
  accepted: { label: "Accepted", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  pending: { label: "Pending", tone: "neutral" },
} satisfies Record<SuggestedEditDecision, { label: string; tone: Tone }>

export function SuggestedEditReview({
  label,
  edits,
  decisions,
  defaultDecisions = {},
  onDecisionChange,
  emptyMessage,
  className,
}: SuggestedEditReviewProps) {
  const copy = useArtifactCopy()
  const [local, setLocal] = useState(defaultDecisions)
  const choices = decisions ?? local
  function change(id: string, decision: SuggestedEditDecision) {
    if (decisions === undefined) setLocal((previous) => ({ ...previous, [id]: decision }))
    onDecisionChange?.(id, decision)
  }
  const review = (
    <section className={clsx("limo-edit-review", className)} aria-label={label}>
      {edits.map((edit) => {
        const decision = Object.hasOwn(choices, edit.id) ? choices[edit.id] : undefined
        const active = decision ?? "pending"
        const state = decisionsDisplay[active]
        return (
          <section key={edit.id} className="limo-review-card" aria-label={edit.title}>
            <div className="limo-artifact-toolbar">
              <strong>{edit.title}</strong>
              <Badge tone={state.tone} role="status">
                {copy[active]}
              </Badge>
            </div>
            {edit.description && <div>{edit.description}</div>}
            <DiffViewer label={copy.changes(edit.title)} before={edit.before} after={edit.after} />
            <div className="limo-artifact-toolbar">
              {active === "pending" ? (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    aria-label={copy.acceptLabel(edit.title)}
                    onClick={() => change(edit.id, "accepted")}
                  >
                    {copy.accept}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={copy.rejectLabel(edit.title)}
                    onClick={() => change(edit.id, "rejected")}
                  >
                    {copy.reject}
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={copy.resetLabel(edit.title)}
                  onClick={() => change(edit.id, "pending")}
                >
                  {copy.reset}
                </Button>
              )}
            </div>
          </section>
        )
      })}
      {!edits.length && <div role="status">{emptyMessage === undefined ? copy.noEdits : emptyMessage}</div>}
    </section>
  )
  return <AdaptiveHeight>{review}</AdaptiveHeight>
}
