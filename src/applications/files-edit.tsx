"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { Pencil } from "lucide-react"
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { CopyButton } from "../foundations/content.js"

export interface InlineEditProps {
  label: string
  value?: string
  defaultValue?: string
  onSave?: (value: string) => void | Promise<void>
  validate?: (value: string) => string | undefined
  required?: boolean
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function InlineEdit({
  label,
  value,
  defaultValue = "",
  onSave,
  validate,
  required = true,
  placeholder = "Add a value",
  disabled,
  className,
}: InlineEditProps) {
  const [local, setLocal] = useState(defaultValue)
  const [draft, setDraft] = useState("")
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string>()
  const pending = useRef(false)
  const shouldRestore = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const current = value ?? local

  useLayoutEffect(() => {
    if (editing) {
      input.current?.focus()
      input.current?.select()
    } else if (shouldRestore.current) {
      shouldRestore.current = false
      trigger.current?.focus()
    }
  }, [editing])

  function close() {
    shouldRestore.current = true
    setEditing(false)
    setError(undefined)
  }

  async function save() {
    if (pending.current || disabled) return
    const next = draft.trim()
    const message = required && !next ? "Enter a value." : validate?.(next)
    if (message) {
      setError(message)
      return
    }
    if (next === current) {
      close()
      return
    }
    pending.current = true
    setSaving(true)
    setError(undefined)
    try {
      await onSave?.(next)
      if (value === undefined) setLocal(next)
      close()
    } catch {
      setError("Could not save this change. Try again.")
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  return (
    <AdaptiveHeight className={clsx("limo-inline-edit", className)}>
      {editing ? (
        <>
          <div className="limo-inline-edit-controls">
            <Input
              ref={input}
              aria-label={label}
              aria-invalid={Boolean(error)}
              value={draft}
              readOnly={saving}
              disabled={disabled}
              onValueChange={(next) => {
                setDraft(next)
                setError(undefined)
              }}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing) return
                if (event.key === "Enter") {
                  event.preventDefault()
                  void save()
                }
                if (event.key === "Escape" && !pending.current) {
                  event.stopPropagation()
                  close()
                }
              }}
            />
            <Button size="sm" loading={saving} disabled={disabled} onClick={save}>
              Save
            </Button>
            <Button size="sm" variant="ghost" disabled={saving} onClick={close}>
              Cancel
            </Button>
          </div>
          {error && (
            <span className="limo-inline-edit-error" role="alert">
              {error}
            </span>
          )}
        </>
      ) : (
        <Button
          ref={trigger}
          variant="ghost"
          aria-label={"Edit " + label}
          disabled={disabled}
          onClick={() => {
            setDraft(current)
            setEditing(true)
          }}
        >
          {current || placeholder} <Pencil size={14} aria-hidden="true" />
        </Button>
      )}
    </AdaptiveHeight>
  )
}

export interface CodeBlockProps {
  code: string
  language?: string
  filename?: string
  copyLabel?: string
  labels?: { code?: string; copied?: string; error?: string }
  onCopy?: (code: string) => Promise<void>
  className?: string
}

export function CodeBlock({
  code,
  language,
  filename,
  copyLabel = "Copy code",
  labels,
  onCopy,
  className,
}: CodeBlockProps) {
  const block = (
    <figure className={clsx("limo-app-code", className)}>
      <figcaption>
        <span>{filename ?? language ?? "Code"}</span>
        <CopyButton
          variant="ghost"
          size="sm"
          text={code}
          copy={onCopy}
          copiedLabel={labels?.copied}
          errorLabel={labels?.error}
        >
          {copyLabel}
        </CopyButton>
      </figcaption>
      <pre tabIndex={0} aria-label={labels?.code ?? (language ? language + " code" : "Code")}>
        <code>{code}</code>
      </pre>
    </figure>
  )
  return <AdaptiveHeight>{block}</AdaptiveHeight>
}

type LineDiff = { kind: "same" | "added" | "removed"; text: string }

const maxComparisonCells = 200_000

function diffLines(before: string, after: string): LineDiff[] {
  const split = (text: string) => (text ? text.split(/\r?\n/) : [])
  const left = split(before)
  const right = split(after)
  let start = 0
  let leftEnd = left.length
  let rightEnd = right.length
  while (start < leftEnd && start < rightEnd && left[start] === right[start]) start++
  while (start < leftEnd && start < rightEnd && left[leftEnd - 1] === right[rightEnd - 1]) {
    leftEnd--
    rightEnd--
  }
  return [
    ...left.slice(0, start).map((text): LineDiff => ({ kind: "same", text })),
    ...diffSegment(left.slice(start, leftEnd), right.slice(start, rightEnd)),
    ...left.slice(leftEnd).map((text): LineDiff => ({ kind: "same", text })),
  ]
}

function diffSegment(left: readonly string[], right: readonly string[]): LineDiff[] {
  const stride = right.length + 1
  if ((left.length + 1) * stride > maxComparisonCells) {
    return [
      ...left.map((text): LineDiff => ({ kind: "removed", text })),
      ...right.map((text): LineDiff => ({ kind: "added", text })),
    ]
  }
  const scores = new Uint32Array((left.length + 1) * stride)
  for (let i = left.length - 1; i >= 0; i--) {
    for (let j = right.length - 1; j >= 0; j--) {
      const index = i * stride + j
      scores[index] =
        left[i] === right[j]
          ? 1 + scores[index + stride + 1]
          : Math.max(scores[index + stride], scores[index + 1])
    }
  }
  const lines: LineDiff[] = []
  let i = 0
  let j = 0
  while (i < left.length || j < right.length) {
    if (i < left.length && j < right.length && left[i] === right[j]) {
      lines.push({ kind: "same", text: left[i++] })
      j++
    } else if (
      i < left.length &&
      (j >= right.length || scores[(i + 1) * stride + j] >= scores[i * stride + j + 1])
    ) {
      lines.push({ kind: "removed", text: left[i++] })
    } else {
      lines.push({ kind: "added", text: right[j++] })
    }
  }
  return lines
}

export interface DiffViewerProps {
  before: string
  after: string
  label?: string
  emptyMessage?: ReactNode
  className?: string
}

export function DiffViewer({
  before,
  after,
  label = "Changes",
  emptyMessage = "No lines to compare.",
  className,
}: DiffViewerProps) {
  const lines = useMemo(() => diffLines(before, after), [before, after])
  let oldLine = 0
  let newLine = 0
  const comparison = (
    <div className={clsx("limo-diff-wrapper", className)} role="region" aria-label={label} tabIndex={0}>
      <table className="limo-diff-table" aria-label={label}>
        <thead>
          <tr>
            <th scope="col">Old</th>
            <th scope="col">New</th>
            <th scope="col">Content</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr key={index} data-change={line.kind}>
              <td>{line.kind !== "added" ? ++oldLine : ""}</td>
              <td>{line.kind !== "removed" ? ++newLine : ""}</td>
              <td>
                <span className="limo-diff-marker" aria-hidden="true">
                  {line.kind === "added" ? "+" : line.kind === "removed" ? "−" : " "}
                </span>
                {line.kind !== "same" && <span className="limo-file-visually-hidden">{line.kind}: </span>}
                <code>{line.text}</code>
              </td>
            </tr>
          ))}
          {!lines.length && (
            <tr>
              <td colSpan={3}>{emptyMessage}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
  return <AdaptiveHeight>{comparison}</AdaptiveHeight>
}
