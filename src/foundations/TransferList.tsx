"use client"

import { ChevronDown, ChevronUp } from "lucide-react"
import { ReorderList } from "../ReorderList.js"
import { clsx } from "clsx"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Fieldset } from "./form.js"
import { useFormReset } from "./form-reset.js"
import type { SelectionOption } from "./selection.js"

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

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

const defaultMessages = {
  en: {
    available: "Available",
    included: "Included",
    searchAvailable: "Search available",
    searchIncluded: "Search included",
    include: "Include selected",
    remove: "Remove selected",
    emptyAvailable: "No available items",
    emptyIncluded: "No included items",
    noMatches: "No matches",
  },
  "zh-CN": {
    available: "可用",
    included: "已选",
    searchAvailable: "搜索可用项",
    searchIncluded: "搜索已选项",
    include: "添加选中项",
    remove: "移除选中项",
    emptyAvailable: "没有可用项",
    emptyIncluded: "没有已选项",
    noMatches: "没有匹配项",
  },
} satisfies Record<LimoLocale, TransferListMessages>

export interface TransferListProps {
  label: string
  options: readonly SelectionOption[]
  /** Included option values. Unknown values are ignored. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  /** Order the included panel by value. Move enabled, visible neighbors with Alt+Arrow or the step buttons. */
  reorderable?: boolean
  /** Unique values in priority order when reorderable, otherwise options order. */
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
  onRank?: (id: string, other: string) => void
  onReset: () => void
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
  onRank,
  onReset,
}: TransferColumnProps) {
  const { locale } = useLimoLocale()
  const [query, setQuery] = useState("")
  const search = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)
  useLayout(() => {
    const host = list.current
    if (!onRank || !host) return
    const row = host.ownerDocument.activeElement?.closest("li")
    if (!row || !host.contains(row)) return
    // offsetTop follows the committed position, even during an interrupted translation.
    const top = row.offsetTop
    const bottom = top + row.offsetHeight
    if (top < host.scrollTop) host.scrollTop = top
    else if (bottom > host.scrollTop + host.clientHeight) host.scrollTop = bottom - host.clientHeight
  }, [onRank, options])
  useFormReset(search, undefined, () => {
    setQuery("")
    onReset()
  })
  const term = query.trim().toLowerCase()
  const visible = options.filter(({ label }) => label.toLowerCase().includes(term))
  const selected = new Set(checked)
  const movable = visible
    .filter((option) => !option.disabled && selected.has(option.value))
    .map(({ value }) => value)

  function move() {
    if (disabled || movable.length === 0) return
    // Native reset clears the DOM before the cancellable reset handler can clear drafts.
    const checkedInputs = list.current?.querySelectorAll<HTMLInputElement>("input:checked")
    const checkedValues = new Set(Array.from(checkedInputs ?? [], (input) => input.value))
    const values = movable.filter((value) => checkedValues.has(value))
    if (values.length === 0) return
    // The action may become disabled once the selected rows leave this group.
    search.current?.focus()
    onMove(values)
  }

  function checkbox(option: SelectionOption) {
    return (
      <label className="limo-transfer-option" key={option.value}>
        <input
          type="checkbox"
          value={option.value}
          checked={selected.has(option.value)}
          disabled={disabled || option.disabled}
          aria-keyshortcuts={onRank && !option.disabled ? "Alt+ArrowUp Alt+ArrowDown" : undefined}
          onChange={(event) => onCheck(option.value, event.currentTarget.checked)}
        />
        <span>{option.label}</span>
      </label>
    )
  }

  const ranked = onRank ? visible.filter((option) => !option.disabled) : []
  const positions = new Map(ranked.map((option, i) => [option.value, i]))
  function priorityRow(option: SelectionOption) {
    const position = positions.get(option.value)
    const other = (step: number) => (position === undefined ? undefined : ranked[position + step])
    function nudge(step: number) {
      const target = other(step)
      if (!disabled && target) onRank?.(option.value, target.value)
    }
    function button(up: boolean) {
      const step = up ? -1 : 1
      const Icon = up ? ChevronUp : ChevronDown
      const label =
        locale === "zh-CN"
          ? (up ? "上移" : "下移") + option.label
          : "Move " + option.label + (up ? " up" : " down")
      return (
        <button
          type="button"
          aria-label={label}
          title={label}
          disabled={disabled || option.disabled}
          aria-disabled={!other(step) || undefined}
          onClick={() => nudge(step)}
        >
          <Icon aria-hidden size={16} />
        </button>
      )
    }
    return (
      <li
        key={option.value}
        onKeyDown={(event) => {
          if (!event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return
          event.preventDefault()
          nudge(event.key === "ArrowUp" ? -1 : 1)
        }}
      >
        {checkbox(option)}
        {button(true)}
        {button(false)}
      </li>
    )
  }

  return (
    <Fieldset className="limo-transfer-panel" legend={title} disabled={disabled}>
      <div className="limo-transfer-panel-content">
        <Input
          ref={search}
          type="search"
          aria-label={searchLabel}
          placeholder={searchLabel}
          value={query}
          onValueChange={setQuery}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) event.preventDefault()
          }}
          size="sm"
        />
        <div className="limo-transfer-scroll" ref={list}>
          <AdaptiveHeight contentClassName="limo-transfer-options">
            {visible.length === 0 ? (
              <p className="limo-transfer-empty">{options.length === 0 ? emptyMessage : noMatches}</p>
            ) : onRank ? (
              <ReorderList
                role="list"
                className="limo-transfer-priority"
                items={visible.map(({ value }) => ({ id: value }))}
              >
                {visible.map((option) => priorityRow(option))}
              </ReorderList>
            ) : (
              visible.map(checkbox)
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
  reorderable = false,
  messages,
  disabled = false,
  className,
}: TransferListProps) {
  const { locale } = useLimoLocale()
  const [local, setLocal] = useState(defaultValue)
  const [checks, setChecks] = useState<Checks>({ available: [], included: [] })
  const words = { ...defaultMessages[locale], ...messages }
  const ordered = useMemo(() => uniqueOptions(options), [options])
  const membership = new Set(value ?? local)
  const available = ordered.filter(({ value }) => !membership.has(value))
  const byId = useMemo(() => new Map(ordered.map((row) => [row.value, row])), [ordered])
  const included = reorderable
    ? [...membership].flatMap((id) => byId.get(id) ?? [])
    : ordered.filter(({ value }) => membership.has(value))
  const ids = included.map((row) => row.value)
  const [proposal, setProposal] = useState<{ id: string; next: string[] }>()
  const confirmed =
    proposal &&
    reorderable &&
    ids.length === proposal.next.length &&
    ids.every((id, i) => id === proposal.next[i])
  function announcement() {
    if (!proposal || !confirmed) return ""
    const i = ids.indexOf(proposal.id)
    const name = included[i].label
    return locale === "zh-CN"
      ? name + "，第 " + (i + 1) + " 位，共 " + ids.length + " 位。"
      : name + ", position " + (i + 1) + " of " + ids.length + "."
  }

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

  function request(next: string[], id?: string) {
    setProposal(id === undefined ? undefined : { id, next })
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  function rank(id: string, other: string) {
    // Swap only the two visible slots. Hidden and locked options keep their absolute indices.
    request(
      ids.map((value) => (value === id ? other : value === other ? id : value)),
      id,
    )
  }
  function move(direction: Direction, values: string[]) {
    const moved = new Set(values)
    if (reorderable) {
      request(direction === "available" ? [...ids, ...values] : ids.filter((id) => !moved.has(id)))
      return
    }
    request(
      ordered
        .filter(({ value }) => (moved.has(value) ? direction === "available" : membership.has(value)))
        .map(({ value }) => value),
    )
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
          onReset={() => setChecks((current) => ({ ...current, available: [] }))}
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
          onRank={reorderable ? rank : undefined}
          onReset={() => setChecks((current) => ({ ...current, included: [] }))}
        />
      </div>
      <div className="limo-visually-hidden" role="status">
        {words.available}: {available.length}. {words.included}: {included.length}.
        {confirmed ? " " + announcement() : ""}
      </div>
    </div>
  )
}
