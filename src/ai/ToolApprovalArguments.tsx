"use client"

import { useLimoLocale } from "../locale.js"

import { useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from "react"
import { Button } from "../controls/actions.js"
import { Input, Textarea } from "../controls/fields.js"

export type ToolApprovalArgumentValue = string | number | boolean
export type ToolApprovalArguments = Readonly<Record<string, ToolApprovalArgumentValue>>

interface ArgumentField<T extends ToolApprovalArgumentValue> {
  name: string
  label: string
  value: T
  description?: string
  readOnly?: boolean
  required?: boolean
  /** Return a safe message to show in the card. The host still validates before execution. */
  validate?: (value: T) => string | undefined
}

/** Use textarea for arguments that may contain line breaks. */
export type ToolApprovalArgument =
  | (ArgumentField<string> & { type: "text" | "textarea" })
  | (ArgumentField<number> & { type: "number" })
  | (ArgumentField<boolean> & { type: "boolean" })

export interface ArgumentSubmission {
  arguments: ToolApprovalArguments
  edited: boolean
}

type DraftValue = string | boolean
type DraftEdit = {
  type: ToolApprovalArgument["type"]
  original: ToolApprovalArgumentValue
  value: DraftValue
}
const argumentCopyEn = {
  validNumber: "Enter a valid number.",
  rounded: "This number would be rounded. Enter a different value.",
  singleLine: "Line breaks are not allowed here. Enter a single line.",
  required: "Enter a value.",
  validate: "Unable to validate this value.",
  unique: "Argument names must be unique.",
  edited: "Edited",
  yes: "Yes",
  no: "No",
  approved: "Approved arguments",
  proposed: "Proposed arguments",
  reset: "Reset edits",
}
const argumentCopy = {
  en: argumentCopyEn,
  "zh-CN": {
    validNumber: "请输入有效的数字。",
    rounded: "此数字会被舍入，请输入其他值。",
    singleLine: "此处不允许换行，请输入单行文本。",
    required: "请输入一个值。",
    validate: "无法验证此值。",
    unique: "参数名称必须唯一。",
    edited: "已修改",
    yes: "是",
    no: "否",
    approved: "已批准参数",
    proposed: "拟议参数",
    reset: "重置修改",
  },
} satisfies Record<"en" | "zh-CN", Record<keyof typeof argumentCopyEn, string>>

type ValidationError = { key: keyof typeof argumentCopyEn } | { message: string }
type ValidationRecord = { field: ToolApprovalArgument; draft: DraftValue; error: ValidationError }
type Errors = ReadonlyMap<number, ValidationRecord>

// A translated label or freshly created field object is not a semantic change.
// Invalidate errors if the actual field contract or attempted draft changed.
function sameField(left: ToolApprovalArgument, right: ToolApprovalArgument) {
  return (
    left.name === right.name &&
    left.type === right.type &&
    Object.is(left.value, right.value) &&
    !!left.readOnly === !!right.readOnly &&
    !!left.required === !!right.required &&
    left.validate === right.validate
  )
}

// Match the current fields to the validation snapshot without assigning one
// old row to multiple new rows. Original object identity wins, including
// duplicate names; otherwise match translated clones by their field contract.
function matchValidationFields(
  previous: readonly ToolApprovalArgument[],
  current: readonly ToolApprovalArgument[],
) {
  const matched = new Map<number, number>()
  const used = new Set<number>()
  function match(predicate: (oldIndex: number, index: number) => boolean) {
    current.forEach((_, index) => {
      if (matched.has(index)) return
      const oldIndex = previous.findIndex(
        (_, candidate) => !used.has(candidate) && predicate(candidate, index),
      )
      if (oldIndex < 0) return
      used.add(oldIndex)
      matched.set(index, oldIndex)
    })
  }
  match((oldIndex, index) => previous[oldIndex] === current[index])
  // Identical cloned duplicates have no intrinsic identity; preserve occurrence
  // order only when the remaining counts agree. Never reuse an ambiguous error
  // for a surviving clone when another indistinguishable field was removed.
  const remainingOld = previous
    .map((field, index) => ({ field, index }))
    .filter(({ index }) => !used.has(index))
  const remainingCurrent = current
    .map((field, index) => ({ field, index }))
    .filter(({ index }) => !matched.has(index))
  match(
    (oldIndex, index) =>
      sameField(previous[oldIndex], current[index]) &&
      remainingOld.filter(({ field }) => sameField(field, current[index])).length ===
        remainingCurrent.filter(({ field }) => sameField(field, current[index])).length,
  )
  return matched
}

function hostError(message?: string): ValidationError | undefined {
  return message ? { message } : undefined
}

function formatNumber(value: number) {
  return Object.is(value, -0) ? "-0" : String(value)
}

function draftValue(field: ToolApprovalArgument, edits: ReadonlyMap<string, DraftEdit>): DraftValue {
  const edit = edits.get(field.name)
  if (!field.readOnly && edit?.type === field.type && Object.is(edit.original, field.value))
    return edit.value
  return field.type === "number" ? formatNumber(field.value) : field.value
}

function numberValue(draft: DraftValue) {
  return typeof draft === "string" && draft !== "" ? Number(draft) : NaN
}

// Compare decimal digits before Number can silently round, ignoring equivalent spellings.
function decimalKey(input: string) {
  const [mantissa, exponent = "0"] = input.split(/[eE]/)
  const [whole, fraction = ""] = mantissa.split(".")
  const sign = whole.startsWith("-") ? "-" : ""
  const digits = (whole + fraction).replace(/^-?0*/, "")
  if (!digits) return sign + "0"
  let end = digits.length
  while (digits[end - 1] === "0") end--
  const scale = Number(exponent) - fraction.length + (digits.length - end)
  return sign + digits.slice(0, end) + "e" + scale
}

function sameNumber(draft: DraftValue, value: number) {
  if (typeof draft !== "string" || draft === "") return false
  const formatted = formatNumber(value)
  return draft === formatted || decimalKey(draft) === decimalKey(formatted)
}

function edited(field: ToolApprovalArgument, value: DraftValue) {
  return field.type === "number" ? !sameNumber(value, field.value) : !Object.is(value, field.value)
}

function fieldError(field: ToolApprovalArgument, draft: DraftValue): ValidationError | undefined {
  try {
    if (field.type === "boolean") return hostError(field.validate?.(Boolean(draft)))
    if (field.type === "number") {
      const value = numberValue(draft)
      if (!Number.isFinite(value)) return { key: "validNumber" }
      if (!sameNumber(draft, value)) return { key: "rounded" }
      return hostError(field.validate?.(value))
    }
    const value = String(draft)
    if (field.type === "text" && /[\r\n]/.test(value)) return { key: "singleLine" }
    if (field.required && !value.trim()) return { key: "required" }
    return hostError(field.validate?.(value))
  } catch {
    return { key: "validate" }
  }
}

export function useApprovalArguments(fields: readonly ToolApprovalArgument[]) {
  const [edits, setEdits] = useState<ReadonlyMap<string, DraftEdit>>(() => new Map())
  const [validation, setValidation] = useState<{
    errors: Errors
    fields: readonly ToolApprovalArgument[]
    focus?: number
  }>(() => ({
    errors: new Map(),
    fields: [],
  }))
  const values = fields.map((field) => draftValue(field, edits))
  const dirty = fields.some((field, index) => edited(field, values[index]))

  const matched = matchValidationFields(validation.fields, fields)

  function errorAt(index: number): ValidationError | undefined {
    const oldIndex = matched.get(index)
    const previous = oldIndex === undefined ? undefined : validation.errors.get(oldIndex)
    const field = fields[index]
    if (
      !previous ||
      !field ||
      !sameField(previous.field, field) ||
      !Object.is(previous.draft, values[index])
    )
      return undefined
    if (
      "key" in previous.error &&
      previous.error.key === "unique" &&
      fields.filter((candidate) => candidate.name === field.name).length < 2
    )
      return undefined
    return previous.error
  }

  const focusIndex =
    validation.focus === undefined
      ? -1
      : fields.findIndex(
          (_, index) => matched.get(index) === validation.focus && errorAt(index) !== undefined,
        )

  // Permanently remove obsolete validation records, so replacing a field's
  // actual contract and later restoring it cannot resurrect an old error.
  useEffect(() => {
    const valid = new Set(
      [...matched].filter(([index]) => errorAt(index) !== undefined).map(([, oldIndex]) => oldIndex),
    )
    if (validation.errors.size === valid.size) return
    setValidation((previous) =>
      previous !== validation
        ? previous
        : {
            ...previous,
            errors: new Map([...previous.errors].filter(([index]) => valid.has(index))),
            focus: previous.focus !== undefined && valid.has(previous.focus) ? previous.focus : undefined,
          },
    )
  }, [validation, matched, fields, values])

  function change(index: number, value: DraftValue) {
    const field = fields[index]
    const { name, type, value: original } = field
    setEdits((previous) => new Map(previous).set(name, { type, original, value }))
    setValidation(({ errors, fields: originalFields }) => {
      const next = new Map(errors)
      const oldIndex = matched.get(index)
      if (oldIndex !== undefined) next.delete(oldIndex)
      return { errors: next, fields: originalFields }
    })
  }

  function reset() {
    setEdits(new Map())
    setValidation({ errors: new Map(), fields: [] })
  }

  function prepare(): ArgumentSubmission | false {
    const errors = new Map<number, ValidationRecord>()
    const entries = new Map<string, ToolApprovalArgumentValue>()
    fields.forEach((field, index) => {
      const draft = values[index]
      const error: ValidationError | undefined = entries.has(field.name)
        ? { key: "unique" }
        : fieldError(field, draft)
      if (error) errors.set(index, { field, draft, error })
      entries.set(field.name, field.type === "number" ? numberValue(draft) : draft)
    })
    const focus = errors.keys().next().value
    setValidation({ errors, fields: [...fields], focus })
    if (errors.size) return false
    return { arguments: Object.freeze(Object.fromEntries(entries)), edited: dirty }
  }

  return { values, dirty, validation, errorAt, focusIndex, change, reset, prepare }
}

function preventImplicitSubmit(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault()
}

function FieldInput({
  field,
  id,
  value,
  error,
  disabled,
  change,
}: {
  field: ToolApprovalArgument
  id: string
  value: DraftValue
  error?: string
  disabled: boolean
  change: (value: DraftValue) => void
}) {
  const description = [
    field.description && id + "-description",
    edited(field, value) && id + "-edited",
    error && id + "-error",
  ]
    .filter(Boolean)
    .join(" ")
  const props = {
    id,
    disabled,
    "aria-describedby": description || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-required": field.type !== "boolean" && field.required ? true : undefined,
  }
  if (field.type === "textarea") {
    return <Textarea {...props} rows={2} value={String(value)} onValueChange={change} />
  }
  if (field.type === "boolean") {
    return (
      <input
        {...props}
        type="checkbox"
        checked={Boolean(value)}
        onChange={(event) => change(event.currentTarget.checked)}
      />
    )
  }
  return (
    <Input
      {...props}
      type={field.type}
      step={field.type === "number" ? "any" : undefined}
      value={String(value)}
      onValueChange={change}
      onKeyDown={preventImplicitSubmit}
    />
  )
}

function ArgumentRow({
  field,
  index,
  id,
  readOnly,
  disabled,
  approved,
  editor,
}: {
  field: ToolApprovalArgument
  index: number
  id: string
  readOnly: boolean
  disabled: boolean
  approved?: ToolApprovalArguments
  editor: ReturnType<typeof useApprovalArguments>
}) {
  const { locale } = useLimoLocale()
  const copy = argumentCopy[locale]
  const validationError = readOnly ? undefined : editor.errorAt(index)
  const error =
    validationError && ("key" in validationError ? copy[validationError.key] : validationError.message)
  if (readOnly || field.readOnly) {
    const value = approved && Object.hasOwn(approved, field.name) ? approved[field.name] : field.value
    const isEdited = !Object.is(value, field.value)
    const formatted = typeof value === "number" ? formatNumber(value) : value
    return (
      <dl id={id} tabIndex={-1} className="limo-tool-argument-readout">
        <dt>
          {field.label}
          {isEdited && <span className="limo-tool-argument-edited">{copy.edited}</span>}
        </dt>
        <dd>
          {typeof formatted === "boolean"
            ? formatted
              ? copy.yes
              : copy.no
            : formatted === ""
              ? "—"
              : formatted}
        </dd>
        {error && <dd className="limo-tool-argument-error">{error}</dd>}
      </dl>
    )
  }

  const value = editor.values[index]
  return (
    <div className="limo-tool-argument">
      <div className="limo-tool-argument-label">
        <label htmlFor={id}>{field.label}</label>
        {edited(field, value) && (
          <span className="limo-tool-argument-edited" id={id + "-edited"}>
            {copy.edited}
          </span>
        )}
      </div>
      <FieldInput
        {...{ field, id, value, error, disabled }}
        change={(value) => editor.change(index, value)}
      />
      {field.description && <p id={id + "-description"}>{field.description}</p>}
      {error && (
        <p className="limo-tool-argument-error" id={id + "-error"}>
          {error}
        </p>
      )}
    </div>
  )
}

export function ToolApprovalArgumentFields({
  fields,
  editor,
  readOnly,
  disabled,
  approved,
  contentRef,
}: {
  fields: readonly ToolApprovalArgument[]
  editor: ReturnType<typeof useApprovalArguments>
  readOnly: boolean
  disabled: boolean
  approved?: ToolApprovalArguments
  contentRef: Ref<HTMLDivElement>
}) {
  const id = useId()
  const title = useRef<HTMLDivElement>(null)
  const focus = editor.focusIndex
  useEffect(() => {
    if (!readOnly && focus >= 0) title.current?.ownerDocument.getElementById(id + "-" + focus)?.focus()
  }, [editor.validation, focus, id, readOnly])
  const { locale } = useLimoLocale()
  const copy = argumentCopy[locale]
  const canReset = editor.dirty && !disabled

  return (
    <div role="group" aria-labelledby={id} className="limo-tool-arguments" ref={contentRef}>
      <div className="limo-tool-argument-label" id={id} ref={title}>
        {approved ? copy.approved : copy.proposed}
      </div>
      {fields.map((field, index) => (
        <ArgumentRow
          key={field.name + ":" + index}
          id={id + "-" + index}
          {...{ field, index, readOnly, disabled, approved, editor }}
        />
      ))}
      {!readOnly && (
        <Button
          size="sm"
          variant="ghost"
          aria-disabled={!canReset}
          onClick={() => {
            if (canReset) editor.reset()
          }}
        >
          {copy.reset}
        </Button>
      )}
    </div>
  )
}
