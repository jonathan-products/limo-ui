"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { clsx } from "clsx"
import { Pencil } from "lucide-react"
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { CopyButton } from "../foundations/content.js"

type FilesEditLabels = {
  placeholder: string
  required: string
  saveError: string
  save: string
  cancel: string
  edit: (label: string) => string
  copyCode: string
  copied: string
  copyFailed: string
  code: string
  languageCode: (language: string) => string
  changes: string
  noLines: string
  old: string
  new: string
  content: string
  added: string
  removed: string
}

const filesEditLabels = {
  en: {
    placeholder: "Add a value",
    required: "Enter a value.",
    saveError: "Could not save this change. Try again.",
    save: "Save",
    cancel: "Cancel",
    edit: (label) => "Edit " + label,
    copyCode: "Copy code",
    copied: "Copied",
    copyFailed: "Copy failed",
    code: "Code",
    languageCode: (language) => language + " code",
    changes: "Changes",
    noLines: "No lines to compare.",
    old: "Old",
    new: "New",
    content: "Content",
    added: "added: ",
    removed: "removed: ",
  },
  "zh-CN": {
    placeholder: "添加内容",
    required: "请输入内容。",
    saveError: "无法保存更改，请重试。",
    save: "保存",
    cancel: "取消",
    edit: (label) => "编辑 " + label,
    copyCode: "复制代码",
    copied: "已复制",
    copyFailed: "复制失败",
    code: "代码",
    languageCode: (language) => language + " 代码",
    changes: "更改",
    noLines: "没有可比较的代码行。",
    old: "原行号",
    new: "新行号",
    content: "内容",
    added: "新增：",
    removed: "删除：",
  },
} satisfies Record<LimoLocale, FilesEditLabels>

type EditError = { kind: "required" | "saveError" } | { kind: "custom"; message: string }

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
  placeholder,
  disabled,
  className,
}: InlineEditProps) {
  const { locale } = useLimoLocale()
  const copy = filesEditLabels[locale]
  const [local, setLocal] = useState(defaultValue)
  const [draft, setDraft] = useState<string>()
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<EditError>()
  const pending = useRef(false)
  const shouldRestore = useRef(false)
  const input = useRef<HTMLInputElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const current = value ?? local
  // Follow controlled updates until typing starts. An empty input is a real edit.
  const text = draft ?? current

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
    const next = text.trim()
    if (required && !next) {
      setError({ kind: "required" })
      return
    }
    const message = validate?.(next)
    if (message) {
      setError({ kind: "custom", message })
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
      setError({ kind: "saveError" })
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
              value={text}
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
              {copy.save}
            </Button>
            <Button size="sm" variant="ghost" disabled={saving} onClick={close}>
              {copy.cancel}
            </Button>
          </div>
          {error && (
            <span className="limo-inline-edit-error" role="alert">
              {error.kind === "custom" ? error.message : copy[error.kind]}
            </span>
          )}
        </>
      ) : (
        <Button
          ref={trigger}
          variant="ghost"
          aria-label={copy.edit(label)}
          disabled={disabled}
          onClick={() => {
            setDraft(undefined)
            setEditing(true)
          }}
        >
          {current || (placeholder ?? copy.placeholder)} <Pencil size={14} aria-hidden="true" />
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
  copyLabel,
  labels,
  onCopy,
  className,
}: CodeBlockProps) {
  const { locale } = useLimoLocale()
  const copy = filesEditLabels[locale]
  const block = (
    <figure className={clsx("limo-app-code", className)}>
      <figcaption>
        <span>{filename ?? language ?? copy.code}</span>
        <CopyButton
          variant="ghost"
          size="sm"
          text={code}
          copy={onCopy}
          copiedLabel={labels?.copied ?? copy.copied}
          errorLabel={labels?.error ?? copy.copyFailed}
        >
          {copyLabel ?? copy.copyCode}
        </CopyButton>
      </figcaption>
      <pre tabIndex={0} aria-label={labels?.code ?? (language ? copy.languageCode(language) : copy.code)}>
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

export function DiffViewer({ before, after, label, emptyMessage, className }: DiffViewerProps) {
  const { locale } = useLimoLocale()
  const copy = filesEditLabels[locale]
  const name = label ?? copy.changes
  const lines = useMemo(() => diffLines(before, after), [before, after])
  let oldLine = 0
  let newLine = 0
  const comparison = (
    <div className={clsx("limo-diff-wrapper", className)} role="region" aria-label={name} tabIndex={0}>
      <table className="limo-diff-table" aria-label={name}>
        <thead>
          <tr>
            <th scope="col">{copy.old}</th>
            <th scope="col">{copy.new}</th>
            <th scope="col">{copy.content}</th>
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
                {line.kind !== "same" && (
                  <span className="limo-file-visually-hidden">{copy[line.kind]}</span>
                )}
                <code>{line.text}</code>
              </td>
            </tr>
          ))}
          {!lines.length && (
            <tr>
              <td colSpan={3}>{emptyMessage === undefined ? copy.noLines : emptyMessage}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
  return <AdaptiveHeight>{comparison}</AdaptiveHeight>
}
