"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Badge } from "../controls/status.js"
import { Text } from "../foundations/layout.js"
import { Dialog } from "../overlays/surfaces.js"

interface ConfirmActionProps {
  title: string
  triggerLabel: string
  confirmLabel: string
  label: string
  children: ReactNode
  onConfirm: () => void
  busy?: boolean
  disabled?: boolean
  confirmDisabled?: boolean
}

function ConfirmAction({
  title,
  triggerLabel,
  confirmLabel,
  label,
  children,
  onConfirm,
  busy,
  disabled,
  confirmDisabled,
}: ConfirmActionProps) {
  const [open, setOpen] = useState(false)
  const pending = useRef(false)
  const safeAction = useRef<HTMLButtonElement>(null)

  function setDialog(next: boolean) {
    pending.current = next
    setOpen(next)
  }

  return (
    <Dialog
      title={title}
      open={open}
      onOpenChange={setDialog}
      initialFocus={safeAction}
      trigger={
        <Button size="sm" disabled={disabled} loading={busy} variant="secondary" aria-label={triggerLabel}>
          {label}
        </Button>
      }
      footer={
        <>
          <Button size="sm" ref={safeAction} variant="secondary" onClick={() => setDialog(false)}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="danger"
            disabled={busy || disabled || confirmDisabled}
            onClick={() => {
              if (!pending.current || confirmDisabled) return
              setDialog(false)
              onConfirm()
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  )
}

export interface RunCheckpoint {
  id: string
  title: string
  description?: ReactNode
  timestamp?: { dateTime: string; label: string }
  current?: boolean
  blockedReason?: string
}

export interface RunCheckpointsProps {
  checkpoints: readonly RunCheckpoint[]
  onRestore: (id: string) => void
  pendingId?: string
  className?: string
}

export function RunCheckpoints({ checkpoints, onRestore, pendingId, className }: RunCheckpointsProps) {
  if (!checkpoints.length)
    return (
      <AdaptiveHeight className="limo-execution-size">
        <Text className={className} size="sm" tone="muted">
          No checkpoints
        </Text>
      </AdaptiveHeight>
    )
  const history = (
    <ol aria-label="Run checkpoints" className={clsx("limo-execution-history", className)}>
      {checkpoints.map((point) => (
        <li key={point.id}>
          <div>
            <Text size="sm" weight="semibold">
              {point.title}
            </Text>
            {point.timestamp && (
              <Text size="xs" tone="muted">
                <time dateTime={point.timestamp.dateTime}>{point.timestamp.label}</time>
              </Text>
            )}
            {point.description != null && (
              <Text size="sm" tone="muted">
                {point.description}
              </Text>
            )}
            {point.blockedReason && (
              <Text size="sm" tone="muted">
                {point.blockedReason}
              </Text>
            )}
          </div>
          {point.current ? (
            <Badge tone="accent">Current</Badge>
          ) : (
            <ConfirmAction
              title={`Restore ${point.title}?`}
              triggerLabel={`Restore ${point.title}`}
              label="Restore"
              confirmLabel="Restore checkpoint"
              busy={pendingId === point.id}
              disabled={!!point.blockedReason || (pendingId !== undefined && pendingId !== point.id)}
              onConfirm={() => onRestore(point.id)}
            >
              <Text size="sm">Resume the run from this saved checkpoint.</Text>
            </ConfirmAction>
          )}
        </li>
      ))}
    </ol>
  )
  return <AdaptiveHeight className="limo-execution-size">{history}</AdaptiveHeight>
}

export interface AgentChange {
  id: string
  title: string
  description?: ReactNode
  dependsOn?: readonly string[]
  undone?: boolean
  blockedReason?: string
}

export interface AgentChangeLedgerProps {
  changes: readonly AgentChange[]
  onUndo: (id: string, affectedIds: string[]) => void
  pendingId?: string
  className?: string
}

function indexDependents(changes: readonly AgentChange[]) {
  const relations = new Map<string, string[]>()
  for (const change of changes) {
    for (const source of new Set(change.dependsOn)) {
      const dependents = relations.get(source) ?? []
      dependents.push(change.id)
      relations.set(source, dependents)
    }
  }
  return relations
}

function affectedChanges(
  changes: readonly AgentChange[],
  relations: ReadonlyMap<string, readonly string[]>,
  id: string,
) {
  const seen = new Set([id])
  const pending = [id]
  while (pending.length) {
    const next = pending.pop()!
    for (const dependent of relations.get(next) ?? []) {
      if (!seen.has(dependent)) {
        seen.add(dependent)
        pending.push(dependent)
      }
    }
  }
  return changes.filter((change) => change.id !== id && !change.undone && seen.has(change.id))
}

export function AgentChangeLedger({ changes, onUndo, pendingId, className }: AgentChangeLedgerProps) {
  if (!changes.length)
    return (
      <AdaptiveHeight className="limo-execution-size">
        <Text className={className} size="sm" tone="muted">
          No changes
        </Text>
      </AdaptiveHeight>
    )
  const relations = indexDependents(changes)
  const ledger = (
    <ol aria-label="Agent change ledger" className={clsx("limo-execution-history", className)}>
      {changes.map((change) => {
        const affected = change.undone ? [] : affectedChanges(changes, relations, change.id)
        const hasLockedDependents = affected.some((entry) => !!entry.blockedReason)
        return (
          <li key={change.id}>
            <div>
              <Text size="sm" weight="semibold">
                {change.title}
              </Text>
              {change.description != null && (
                <Text size="sm" tone="muted">
                  {change.description}
                </Text>
              )}
              {change.blockedReason && (
                <Text size="sm" tone="muted">
                  {change.blockedReason}
                </Text>
              )}
            </div>
            {change.undone ? (
              <Badge>Undone</Badge>
            ) : (
              <ConfirmAction
                title={`Undo ${change.title}?`}
                triggerLabel={`Undo ${change.title}`}
                label="Undo"
                confirmLabel="Undo change"
                busy={pendingId === change.id}
                disabled={!!change.blockedReason || (pendingId !== undefined && pendingId !== change.id)}
                confirmDisabled={hasLockedDependents}
                onConfirm={() =>
                  onUndo(
                    change.id,
                    affected.map(({ id }) => id),
                  )
                }
              >
                {affected.length ? (
                  <>
                    <Text size="sm">Undoing this change also affects these dependent changes.</Text>
                    <ul className="limo-execution-affected">
                      {affected.map((entry) => (
                        <li key={entry.id}>
                          <Text size="sm">{entry.title}</Text>
                          {entry.blockedReason && (
                            <Text size="xs" tone="danger">
                              {entry.blockedReason}
                            </Text>
                          )}
                        </li>
                      ))}
                    </ul>
                    {hasLockedDependents && (
                      <Text size="sm" tone="danger">
                        Resolve locked changes before undoing this change.
                      </Text>
                    )}
                  </>
                ) : (
                  <Text size="sm">No other applied changes depend on this change.</Text>
                )}
              </ConfirmAction>
            )}
          </li>
        )
      })}
    </ol>
  )
  return <AdaptiveHeight className="limo-execution-size">{ledger}</AdaptiveHeight>
}
