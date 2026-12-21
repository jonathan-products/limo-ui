"use client"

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
type Errors = ReadonlyMap<ToolApprovalArgument, string>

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

function fieldError(field: ToolApprovalArgument, draft: DraftValue) {
  try {
    if (field.type === "boolean") return field.validate?.(Boolean(draft))
    if (field.type === "number") {
      const value = numberValue(draft)
      if (!Number.isFinite(value)) return "Enter a valid number."
      if (!sameNumber(draft, value)) return "This number would be rounded. Enter a different value."
      return field.validate?.(value)
    }
    const value = String(draft)
    if (field.type === "text" && /[\r\n]/.test(value))
      return "Line breaks are not allowed here. Enter a single line."
    if (field.required && !value.trim()) return "Enter a value."
    return field.validate?.(value)
  } catch {
    return "Unable to validate this value."
  }
}

export function useApprovalArguments(fields: readonly ToolApprovalArgument[]) {
  const [edits, setEdits] = useState<ReadonlyMap<string, DraftEdit>>(() => new Map())
  const [validation, setValidation] = useState<{ errors: Errors; focus?: ToolApprovalArgument }>(() => ({
    errors: new Map(),
  }))
  const values = fields.map((field) => draftValue(field, edits))
  const dirty = fields.some((field, index) => edited(field, values[index]))

  function change(index: number, value: DraftValue) {
    const field = fields[index]
    const { name, type, value: original } = field
    setEdits((previous) => new Map(previous).set(name, { type, original, value }))
    setValidation(({ errors }) => {
      const next = new Map(errors)
      next.delete(field)
      return { errors: next }
    })
  }

  function reset() {
    setEdits(new Map())
    setValidation({ errors: new Map() })
  }

  function prepare(): ArgumentSubmission | false {
    const errors = new Map<ToolApprovalArgument, string>()
    const entries = new Map<string, ToolApprovalArgumentValue>()
    fields.forEach((field, index) => {
      const draft = values[index]
      const error = entries.has(field.name) ? "Argument names must be unique." : fieldError(field, draft)
      if (error) errors.set(field, error)
      entries.set(field.name, field.type === "number" ? numberValue(draft) : draft)
    })
    const focus = errors.keys().next().value
    setValidation({ errors, focus })
    if (errors.size) return false
    return { arguments: Object.freeze(Object.fromEntries(entries)), edited: dirty }
  }

  return { values, dirty, validation, change, reset, prepare }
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
  const error = readOnly ? undefined : editor.validation.errors.get(field)
  if (readOnly || field.readOnly) {
    const value = approved && Object.hasOwn(approved, field.name) ? approved[field.name] : field.value
    const isEdited = !Object.is(value, field.value)
    const formatted = typeof value === "number" ? formatNumber(value) : value
    return (
      <dl id={id} tabIndex={-1} className="limo-tool-argument-readout">
        <dt>
          {field.label}
          {isEdited && <span className="limo-tool-argument-edited">Edited</span>}
        </dt>
        <dd>
          {typeof formatted === "boolean" ? (formatted ? "Yes" : "No") : formatted === "" ? "—" : formatted}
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
            Edited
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
  const focus = editor.validation.focus === undefined ? -1 : fields.indexOf(editor.validation.focus)
  useEffect(() => {
    if (!readOnly && focus >= 0) title.current?.ownerDocument.getElementById(id + "-" + focus)?.focus()
  }, [editor.validation, focus, id, readOnly])
  const canReset = editor.dirty && !disabled

  return (
    <div role="group" aria-labelledby={id} className="limo-tool-arguments" ref={contentRef}>
      <div className="limo-tool-argument-label" id={id} ref={title}>
        {approved ? "Approved arguments" : "Proposed arguments"}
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
          Reset edits
        </Button>
      )}
    </div>
  )
}
