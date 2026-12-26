"use client"

import {
  forwardRef,
  useImperativeHandle,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"
import { ArrowLeft, Search, X } from "lucide-react"
import { clsx } from "clsx"
import { useLimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import type { FilterRule } from "./data-views.js"
import {
  describeRule,
  getSuggestions,
  searchCopy,
  Suggestions,
  type PowerSearchField,
  type Draft,
  type Suggestion,
} from "./PowerSearchOptions.js"

export type { PowerSearchField, PowerSearchOption } from "./PowerSearchOptions.js"

export interface PowerSearchProps {
  label: string
  /** Use unique field IDs and unique values within each field. */
  fields: readonly PowerSearchField[]
  value?: readonly FilterRule[]
  defaultValue?: readonly FilterRule[]
  onValueChange?: (rules: FilterRule[]) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

const initial: Draft = { query: "" }

function staleEdit(draft: Draft, rules: readonly FilterRule[], fields: readonly PowerSearchField[]) {
  if (draft.field !== undefined && !fields.some((field) => field.id === draft.field)) return true
  if (!draft.editing) return false
  const { index, rule } = draft.editing
  const current = rules[index]
  return (
    !current ||
    current.field !== rule.field ||
    current.operator !== rule.operator ||
    current.value !== rule.value
  )
}

/** Composes FilterRule values locally. The host chooses how to combine and apply them. */
export const PowerSearch = forwardRef<HTMLInputElement, PowerSearchProps>(function PowerSearch(
  { label, fields, value, defaultValue = [], onValueChange, placeholder, disabled, className },
  ref,
) {
  const { locale } = useLimoLocale()
  const copy = searchCopy[locale]
  const [local, setLocal] = useState(defaultValue)
  const rules = value ?? local
  const [draft, setDraft] = useState(initial)
  const [expanded, setExpanded] = useState(false)
  const [index, setIndex] = useState(0)
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => input.current!, [])
  const tokens = useRef<HTMLDivElement>(null)
  const field = fields.find(({ id }) => id === draft.field)
  const stale = staleEdit(draft, rules, fields)
  const open = !disabled && !stale && expanded
  const choices = open ? getSuggestions(fields, rules, draft, copy) : []
  const active = index < choices.length ? index : 0
  const editing = draft.editing?.index
  const hint = !field
    ? (placeholder ?? copy.fields)
    : !draft.operator
      ? copy.operators
      : field.options
        ? copy.values
        : copy.input

  useEffect(() => {
    if (disabled || stale) {
      setDraft(initial)
      setExpanded(false)
      setIndex(0)
    }
  }, [disabled, stale])

  function begin(next: Draft) {
    setDraft(next)
    setIndex(0)
    setExpanded(true)
    input.current?.focus()
  }

  function close() {
    input.current?.focus()
    setExpanded(false)
    setDraft(initial)
    setIndex(0)
  }

  function cancel() {
    close()
    if (editing !== undefined)
      tokens.current?.querySelectorAll<HTMLButtonElement>("[data-edit]")[editing]?.focus()
  }

  function commit(next: FilterRule[], keepDraft = false) {
    if (value === undefined) setLocal(next)
    if (keepDraft) {
      setExpanded(false)
      input.current?.focus()
    } else close()
    onValueChange?.(next)
  }

  function choose({ next }: Suggestion) {
    if (!("value" in next)) {
      begin({ ...next, query: "", editing: draft.editing })
      return
    }
    commit(editing === undefined ? [...rules, next] : rules.map((rule, i) => (i === editing ? next : rule)))
  }

  function edit(i: number) {
    const rule = rules[i]
    const selected = fields.find((item) => item.id === rule.field)
    begin({
      editing: { index: i, rule },
      field: selected?.id,
      operator: selected && rule.operator,
      query: selected && !selected.options ? rule.value : "",
    })
  }

  function back() {
    begin({ field: draft.operator ? field?.id : undefined, editing: draft.editing, query: "" })
  }

  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    const { key } = event
    // A new query belongs to the input. Only an applied token has an edit to roll back.
    if (key === "Escape" && editing === undefined && (draft.query || field)) {
      if (open || event.target !== input.current) {
        input.current?.focus()
        event.preventDefault()
        event.stopPropagation()
        setExpanded(false)
      }
      return
    }
    if (key === "Escape" && (open || draft !== initial)) {
      event.preventDefault()
      event.stopPropagation()
      cancel()
    }
    if (event.target !== input.current) return
    if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault()
      setExpanded(true)
      if (choices.length)
        setIndex((active + (key === "ArrowUp" ? -1 : 1) + choices.length) % choices.length)
    } else if (key === "Enter") {
      event.preventDefault()
      if (!open) setExpanded(true)
      else if (choices[active]) choose(choices[active])
    } else if (key === "Tab") {
      setExpanded(false)
    } else if (key === "Backspace" && !draft.query) {
      event.preventDefault()
      if (field) back()
      else if (rules.length && editing === undefined) edit(rules.length - 1)
    }
  }

  return (
    <div
      className={clsx("limo-power-search", className)}
      onKeyDown={navigate}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded(false)
      }}
    >
      <AdaptiveHeight>
        <div className="limo-power-surface">
          <div className="limo-power-input">
            {field ? (
              <button type="button" disabled={disabled} aria-label={copy.back} onClick={back}>
                <ArrowLeft size={17} aria-hidden />
              </button>
            ) : (
              <Search size={17} aria-hidden />
            )}
            <input
              ref={input}
              role="combobox"
              autoComplete="off"
              aria-label={label}
              aria-autocomplete="list"
              aria-describedby={field ? id + "-step" : undefined}
              aria-expanded={open}
              aria-controls={open ? id : undefined}
              aria-activedescendant={choices.length ? id + "-" + active : undefined}
              placeholder={hint}
              disabled={disabled}
              value={draft.query}
              onChange={(event) => begin({ ...draft, query: event.target.value })}
              onClick={() => setExpanded(true)}
            />
            {(open || draft !== initial || rules.length > 0) && (
              <button
                type="button"
                aria-label={open || draft !== initial ? copy.cancel : copy.clear}
                disabled={disabled}
                onClick={() => (open || draft !== initial ? cancel() : commit([]))}
              >
                <X size={16} aria-hidden />
              </button>
            )}
          </div>
          {field && (
            <div id={id + "-step"} className="limo-power-step">
              {field.label} {draft.operator && copy[draft.operator]}
            </div>
          )}
          {open && (
            <div className="limo-power-editor">
              <Suggestions
                id={id}
                label={copy.suggestions}
                choices={choices}
                active={active}
                highlight={setIndex}
                choose={choose}
              />
              {!choices.length && (
                <div role="status">
                  {!fields.length
                    ? copy.empty
                    : !draft.query && !field?.options
                      ? copy.input
                      : copy.matches}
                </div>
              )}
            </div>
          )}
        </div>
        {!!rules.length && (
          <div className="limo-power-tokens" ref={tokens}>
            {rules.map((rule, i) => {
              const definition = fields.find((item) => item.id === rule.field)
              const text = describeRule(rule, definition, copy)
              const icon =
                definition?.options?.find(({ value }) => value === rule.value)?.icon ?? definition?.icon
              return (
                <div key={i} data-editing={editing === i || undefined}>
                  <button
                    type="button"
                    data-edit=""
                    aria-label={copy.edit + " " + text}
                    disabled={disabled}
                    onClick={() => edit(i)}
                  >
                    {icon && <span aria-hidden>{icon}</span>}
                    <span>{text}</span>
                  </button>
                  <button
                    type="button"
                    aria-label={copy.remove + " " + text}
                    disabled={disabled}
                    onClick={() =>
                      commit(
                        rules.filter((_, index) => index !== i),
                        editing === undefined,
                      )
                    }
                  >
                    <X size={14} aria-hidden />
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </AdaptiveHeight>
    </div>
  )
})
