"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Badge } from "../controls/status.js"
import { Text } from "../foundations/layout.js"
import { Dialog } from "../overlays/surfaces.js"

const en = {
  cancel: "Cancel",
  noCheckpoints: "No checkpoints",
  checkpoints: "Run checkpoints",
  current: "Current",
  restore: "Restore",
  restoreCheckpoint: "Restore checkpoint",
  resume: "Resume the run from this saved checkpoint.",
  noChanges: "No changes",
  ledger: "Agent change ledger",
  undone: "Undone",
  undo: "Undo",
  undoChange: "Undo change",
  dependent: "Undoing this change also affects these dependent changes.",
  locked: "Resolve locked changes before undoing this change.",
  noDependents: "No other applied changes depend on this change.",
}
const messages = {
  en,
  "zh-CN": {
    cancel: "取消",
    noCheckpoints: "暂无检查点",
    checkpoints: "运行检查点",
    current: "当前",
    restore: "恢复",
    restoreCheckpoint: "恢复检查点",
    resume: "从此已保存的检查点继续运行。",
    noChanges: "暂无变更",
    ledger: "智能体变更记录",
    undone: "已撤销",
    undo: "撤销",
    undoChange: "撤销变更",
    dependent: "撤销此变更也会影响以下依赖变更。",
    locked: "撤销前请先处理被锁定的变更。",
    noDependents: "没有其他已应用变更依赖此变更。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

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
  const { locale } = useLimoLocale()
  const m = messages[locale]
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
            {m.cancel}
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
  const { locale } = useLimoLocale()
  const m = messages[locale]
  if (!checkpoints.length)
    return (
      <AdaptiveHeight className="limo-execution-size">
        <Text className={className} size="sm" tone="muted">
          {m.noCheckpoints}
        </Text>
      </AdaptiveHeight>
    )
  const history = (
    <ol aria-label={m.checkpoints} className={clsx("limo-execution-history", className)}>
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
            <Badge tone="accent">{m.current}</Badge>
          ) : (
            <ConfirmAction
              title={locale === "zh-CN" ? `恢复「${point.title}」？` : `Restore ${point.title}?`}
              triggerLabel={locale === "zh-CN" ? `恢复 ${point.title}` : `Restore ${point.title}`}
              label={m.restore}
              confirmLabel={m.restoreCheckpoint}
              busy={pendingId === point.id}
              disabled={!!point.blockedReason || (pendingId !== undefined && pendingId !== point.id)}
              onConfirm={() => onRestore(point.id)}
            >
              <Text size="sm">{m.resume}</Text>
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
  const { locale } = useLimoLocale()
  const m = messages[locale]
  if (!changes.length)
    return (
      <AdaptiveHeight className="limo-execution-size">
        <Text className={className} size="sm" tone="muted">
          {m.noChanges}
        </Text>
      </AdaptiveHeight>
    )
  const relations = indexDependents(changes)
  const ledger = (
    <ol aria-label={m.ledger} className={clsx("limo-execution-history", className)}>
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
              <Badge>{m.undone}</Badge>
            ) : (
              <ConfirmAction
                title={locale === "zh-CN" ? `撤销「${change.title}」？` : `Undo ${change.title}?`}
                triggerLabel={locale === "zh-CN" ? `撤销 ${change.title}` : `Undo ${change.title}`}
                label={m.undo}
                confirmLabel={m.undoChange}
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
                    <Text size="sm">{m.dependent}</Text>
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
                        {m.locked}
                      </Text>
                    )}
                  </>
                ) : (
                  <Text size="sm">{m.noDependents}</Text>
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
