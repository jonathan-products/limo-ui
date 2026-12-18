"use client"

import { clsx } from "clsx"
import { useMemo, useRef, useState } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Fieldset } from "./form.js"
import type { SelectionOption } from "./selection.js"

export interface TransferListMessages {
  available: string
  included: string
  searchAvailable: string
  searchIncluded: string
  include: string
  remove: string
  emptyAvailable: string
  emptyIncluded: string
  noMatches: string
}

const defaultMessages: TransferListMessages = {
  available: "Available",
  included: "Included",
  searchAvailable: "Search available",
  searchIncluded: "Search included",
  include: "Include selected",
  remove: "Remove selected",
  emptyAvailable: "No available items",
  emptyIncluded: "No included items",
  noMatches: "No matches",
}

export interface TransferListProps {
  label: string
  options: readonly SelectionOption[]
  /** Included option values. Unknown values are ignored. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  /** Receives unique included values in options order. */
  onValueChange?: (value: string[]) => void
  messages?: Partial<TransferListMessages>
  disabled?: boolean
  className?: string
}

type Direction = "available" | "included"
type Checks = Record<Direction, readonly string[]>

function uniqueOptions(options: readonly SelectionOption[]) {
  const seen = new Set<string>()
  return options.filter(({ value }) => {
    if (seen.has(value)) return false
    seen.add(value)
    return true
  })
}

function currentChecks(checked: readonly string[], options: readonly SelectionOption[]) {
  if (checked.length === 0) return checked
  const enabled = new Set(options.filter(({ disabled }) => !disabled).map(({ value }) => value))
  const current = checked.filter((value) => enabled.has(value))
  return current.length === checked.length ? checked : current
}

interface TransferColumnProps {
  title: string
  searchLabel: string
  actionLabel: string
  emptyMessage: string
  noMatches: string
  options: readonly SelectionOption[]
  checked: readonly string[]
  disabled: boolean
  onCheck: (value: string, next: boolean) => void
  onMove: (values: string[]) => void
}

function TransferColumn({
  title,
  searchLabel,
  actionLabel,
  emptyMessage,
  noMatches,
  options,
  checked,
  disabled,
  onCheck,
  onMove,
}: TransferColumnProps) {
  const [query, setQuery] = useState("")
  const search = useRef<HTMLInputElement>(null)
  const term = query.trim().toLowerCase()
  const visible = options.filter(({ label }) => label.toLowerCase().includes(term))
  const selected = new Set(checked)
  const movable = visible
    .filter((option) => !option.disabled && selected.has(option.value))
    .map(({ value }) => value)

  function move() {
    if (disabled || movable.length === 0) return
    // The action may become disabled once the selected rows leave this group.
    search.current?.focus()
    onMove(movable)
  }

  return (
    <Fieldset className="limo-transfer-panel" legend={title} disabled={disabled}>
      <div className="limo-transfer-panel-content">
        <Input
          ref={search}
          type="search"
          aria-label={searchLabel}
          value={query}
          onValueChange={setQuery}
          size="sm"
        />
        <div className="limo-transfer-scroll">
          <AdaptiveHeight contentClassName="limo-transfer-options">
            {visible.length === 0 ? (
              <p className="limo-transfer-empty">{options.length === 0 ? emptyMessage : noMatches}</p>
            ) : (
              visible.map((option) => (
                <label className="limo-transfer-option" key={option.value}>
                  <input
                    type="checkbox"
                    checked={selected.has(option.value)}
                    disabled={disabled || option.disabled}
                    onChange={(event) => onCheck(option.value, event.currentTarget.checked)}
                  />
                  <span>{option.label}</span>
                </label>
              ))
            )}
          </AdaptiveHeight>
        </div>
        <Button variant="secondary" size="sm" disabled={disabled || movable.length === 0} onClick={move}>
          {actionLabel}
        </Button>
      </div>
    </Fieldset>
  )
}

export function TransferList({
  label,
  options,
  value,
  defaultValue = [],
  onValueChange,
  messages,
  disabled = false,
  className,
}: TransferListProps) {
  const [local, setLocal] = useState(defaultValue)
  const [checks, setChecks] = useState<Checks>({ available: [], included: [] })
  const words = { ...defaultMessages, ...messages }
  const ordered = useMemo(() => uniqueOptions(options), [options])
  const membership = new Set(value ?? local)
  const available = ordered.filter(({ value }) => !membership.has(value))
  const included = ordered.filter(({ value }) => membership.has(value))

  const availableChecks = currentChecks(checks.available, available)
  const includedChecks = currentChecks(checks.included, included)

  // External transfers or option removal retire drafts from the previous group.
  if (availableChecks !== checks.available || includedChecks !== checks.included) {
    setChecks({ available: availableChecks, included: includedChecks })
  }

  function check(direction: Direction, id: string, next: boolean) {
    setChecks((current) => ({
      ...current,
      [direction]: next ? [...current[direction], id] : current[direction].filter((value) => value !== id),
    }))
  }

  function move(direction: Direction, ids: string[]) {
    const moved = new Set(ids)
    const next = ordered
      .filter(({ value }) => (moved.has(value) ? direction === "available" : membership.has(value)))
      .map(({ value }) => value)
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }

  return (
    <div className={clsx("limo-transfer-list", className)} role="group" aria-label={label}>
      <div className="limo-transfer-columns">
        <TransferColumn
          title={words.available}
          searchLabel={words.searchAvailable}
          actionLabel={words.include}
          emptyMessage={words.emptyAvailable}
          noMatches={words.noMatches}
          options={available}
          checked={availableChecks}
          disabled={disabled}
          onCheck={(id, next) => check("available", id, next)}
          onMove={(ids) => move("available", ids)}
        />
        <TransferColumn
          title={words.included}
          searchLabel={words.searchIncluded}
          actionLabel={words.remove}
          emptyMessage={words.emptyIncluded}
          noMatches={words.noMatches}
          options={included}
          checked={includedChecks}
          disabled={disabled}
          onCheck={(id, next) => check("included", id, next)}
          onMove={(ids) => move("included", ids)}
        />
      </div>
      <div className="limo-visually-hidden" role="status">
        {words.available}: {available.length}. {words.included}: {included.length}.
      </div>
    </div>
  )
}
