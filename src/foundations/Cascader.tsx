"use client"

import { clsx } from "clsx"
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react"
import { Button } from "../controls/actions.js"
import { Popover } from "../overlays/anchored.js"
import { useRowSelection } from "../useRowSelection.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

export interface CascaderOption {
  /** Unique among siblings. The same value may appear elsewhere in the tree. */
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
  readonly children?: readonly CascaderOption[]
}

export type CascaderPath = readonly string[]

export interface CascaderMessages {
  cancel: string
  empty: string
  back: (label: string) => string
}

export interface CascaderProps {
  label: string
  options: readonly CascaderOption[]
  /** A leaf path, or null to control an empty value. */
  value?: CascaderPath | null
  defaultValue?: CascaderPath
  /** Called only when a user selects a leaf. */
  onValueChange?: (value: CascaderPath) => void
  placeholder?: string
  disabled?: boolean
  messages?: Partial<CascaderMessages>
  className?: string
}

const defaults = {
  en: {
    cancel: "Cancel",
    empty: "No options available",
    back: (label: string) => "Back to " + label,
    placeholder: "Choose a path",
    separator: ": ",
  },
  "zh-CN": {
    cancel: "取消",
    empty: "无可用选项",
    back: (label: string) => "返回 " + label,
    placeholder: "选择路径",
    separator: "：",
  },
} satisfies Record<LimoLocale, CascaderMessages & { placeholder: string; separator: string }>

function readSelection(options: readonly CascaderOption[], path: CascaderPath | null) {
  const trail: CascaderOption[] = []
  let siblings = options
  for (const value of path ?? []) {
    const option = siblings.find((item) => item.value === value)
    if (!option) return []
    trail.push(option)
    siblings = option.children ?? []
  }
  return trail.at(-1)?.children?.length ? [] : trail
}

function readColumns(options: readonly CascaderOption[], draft: CascaderPath) {
  const columns = [options]
  const branches: CascaderOption[] = []
  for (const value of draft) {
    const option = columns.at(-1)?.find((item) => item.value === value)
    if (!option?.children?.length || option.disabled) break
    branches.push(option)
    columns.push(option.children)
  }
  return { columns, branches }
}

function enabledButtons(group: Element | null | undefined) {
  return [...(group?.querySelectorAll<HTMLButtonElement>("[data-cascader-option]:not(:disabled)") ?? [])]
}

function currentDirection(node: HTMLElement | null) {
  const computed = node?.ownerDocument.defaultView?.getComputedStyle(node).direction
  return (computed || node?.closest("[dir]")?.getAttribute("dir")) === "rtl" ? "rtl" : "ltr"
}

interface CascaderColumnProps {
  siblings: readonly CascaderOption[]
  level: number
  label: string
  active: boolean
  current?: CascaderOption
  first?: CascaderOption
  preferred: RefObject<HTMLButtonElement | null>
  empty: string
  onMove: (event: KeyboardEvent<HTMLDivElement>, level: number, siblings: readonly CascaderOption[]) => void
  onChoose: (option: CascaderOption, level: number) => void
}

function CascaderColumn({
  siblings,
  level,
  label,
  active,
  current,
  first,
  preferred,
  empty,
  onMove,
  onChoose,
}: CascaderColumnProps) {
  const list = useRef<HTMLDivElement>(null)
  useRowSelection(list, '.limo-cascader-option[aria-current="true"]', current?.value, siblings)

  return (
    <div
      className="limo-cascader-column"
      ref={list}
      role="group"
      aria-label={label}
      data-cascader-level={level}
      data-active-column={active || undefined}
      onKeyDown={(event) => onMove(event, level, siblings)}
    >
      {siblings.length === 0 && <p className="limo-cascader-empty">{empty}</p>}
      {siblings.map((option) => {
        const branch = Boolean(option.children?.length)
        const selected = current === option
        return (
          <button
            key={option.value}
            ref={active && option === first ? preferred : undefined}
            type="button"
            className="limo-action-item limo-cascader-option"
            data-cascader-option={option.value}
            aria-expanded={branch ? selected : undefined}
            aria-current={selected || undefined}
            disabled={option.disabled}
            onClick={() => onChoose(option, level)}
          >
            <span>{option.label}</span>
            {branch ? (
              <ChevronRight className="limo-cascader-chevron" size={15} aria-hidden="true" />
            ) : selected ? (
              <Check size={15} aria-hidden="true" />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}

export function Cascader({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  disabled,
  messages,
  className,
}: CascaderProps) {
  const { locale } = useLimoLocale()
  const [localValue, setLocalValue] = useState<CascaderPath | null>(defaultValue ?? null)
  const [draft, setDraft] = useState<CascaderPath>([])
  const [open, setOpen] = useState(false)
  const [direction, setDirection] = useState<"ltr" | "rtl">("ltr")
  const trigger = useRef<HTMLButtonElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const preferred = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const lastFocused = useRef<Element>(null)
  const pendingFocus = useRef<{ level: number; value?: string }>(null)
  const selection = readSelection(options, value === undefined ? localValue : value)
  const { columns, branches } = useMemo(() => readColumns(options, draft), [options, draft])
  const activeLevel = columns.length - 1
  const words = { ...defaults[locale], ...messages }
  const text = selection.length
    ? selection.map((item) => item.label).join(" / ")
    : (placeholder ?? words.placeholder)

  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])

  useEffect(() => {
    if (draft.length !== branches.length) setDraft(branches.map((item) => item.value))
  }, [draft.length, branches])

  useEffect(() => {
    const popup = content.current
    if (!open || disabled || !popup) return
    const dialog = popup.closest('[role="dialog"]')
    const restoreOptionFocus = (afterResize = false) => {
      const request = pendingFocus.current
      const previous = lastFocused.current
      const { activeElement, body } = popup.ownerDocument
      const lostFocus =
        previous &&
        (activeElement === body || activeElement === dialog || activeElement === previous) &&
        (!popup.contains(previous) ||
          previous.matches(":disabled") ||
          (afterResize && previous.getClientRects().length === 0))
      if (!request && !lostFocus) return

      pendingFocus.current = null
      const level = Math.min(request?.level ?? activeLevel, activeLevel)
      const choices = enabledButtons(popup.querySelector(`[data-cascader-level="${level}"]`))
      const target = choices.find((choice) => choice.dataset.cascaderOption === request?.value)
      const destination = target ?? choices[0] ?? back.current ?? cancel.current
      destination?.focus()
    }

    restoreOptionFocus()
    // The responsive column rule follows this container, which can resize without a viewport change.
    const Observer = popup.ownerDocument.defaultView?.ResizeObserver
    if (!Observer) return
    const observer = new Observer(() => restoreOptionFocus(true))
    observer.observe(popup)
    return () => observer.disconnect()
  }, [activeLevel, columns, disabled, open])

  function show(next: boolean) {
    if (next && disabled) return
    lastFocused.current = null
    if (next) {
      setDirection(currentDirection(trigger.current))
      setDraft(selection.slice(0, -1).map((item) => item.value))
    } else {
      pendingFocus.current = null
    }
    setOpen(next)
  }

  function choose(option: CascaderOption, level: number) {
    if (!open || disabled || option.disabled) return
    const path = [...branches.slice(0, level).map((item) => item.value), option.value]
    if (option.children?.length) {
      pendingFocus.current = { level: level + 1 }
      setDraft(path)
      return
    }
    if (value === undefined) setLocalValue(path)
    show(false)
    onValueChange?.(path)
  }

  function goBack(level: number) {
    pendingFocus.current = { level: level - 1, value: branches[level - 1]?.value }
    setDraft(branches.slice(0, level - 1).map((item) => item.value))
  }

  function move(event: KeyboardEvent<HTMLDivElement>, level: number, siblings: readonly CascaderOption[]) {
    const buttons = enabledButtons(event.currentTarget)
    const index = buttons.findIndex((item) => item === event.target)
    if (index < 0) return
    const forward = direction === "rtl" ? "ArrowLeft" : "ArrowRight"
    const backward = direction === "rtl" ? "ArrowRight" : "ArrowLeft"
    if (event.key === backward && level > 0) {
      event.preventDefault()
      goBack(level)
      return
    }
    if (event.key === forward) {
      const option = siblings.find((item) => item.value === buttons[index].dataset.cascaderOption)
      if (!option?.children?.length) return
      event.preventDefault()
      choose(option, level)
      return
    }
    let next: number
    switch (event.key) {
      case "ArrowDown":
        next = (index + 1) % buttons.length
        break
      case "ArrowUp":
        next = (index + buttons.length - 1) % buttons.length
        break
      case "Home":
        next = 0
        break
      case "End":
        next = buttons.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    buttons[next].focus()
  }

  const showsSelection =
    selection.length === columns.length && branches.every((item, level) => item === selection[level])
  const activeColumn = columns[activeLevel]
  const selected = showsSelection ? selection[activeLevel] : undefined
  const first = selected && !selected.disabled ? selected : activeColumn.find((option) => !option.disabled)

  return (
    <Popover
      open={open && !disabled}
      onOpenChange={show}
      initialFocus={first ? preferred : cancel}
      align="start"
      className="limo-cascader-popover"
      style={{ direction }}
      title={label}
      trigger={
        <Button
          ref={trigger}
          variant="secondary"
          className={clsx("limo-cascader-trigger", className)}
          aria-label={label + words.separator + text}
          title={text}
          disabled={disabled}
        >
          <span>{text}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </Button>
      }
    >
      <div
        className="limo-cascader-body"
        ref={content}
        dir={direction}
        onFocusCapture={(event) => {
          lastFocused.current = event.target
        }}
      >
        {activeLevel > 0 && (
          <div className="limo-cascader-context">
            <Button ref={back} variant="ghost" size="sm" onClick={() => goBack(activeLevel)}>
              <ChevronLeft className="limo-cascader-chevron" size={15} aria-hidden="true" />
              {words.back(branches[activeLevel - 2]?.label ?? label)}
            </Button>
            <p className="limo-cascader-path">{branches.map((option) => option.label).join(" / ")}</p>
          </div>
        )}
        <div className="limo-cascader-columns">
          {columns.map((siblings, level) => (
            <CascaderColumn
              key={level}
              siblings={siblings}
              level={level}
              label={branches[level - 1]?.label ?? label}
              active={level === activeLevel}
              current={branches[level] ?? (level === activeLevel ? selected : undefined)}
              first={first}
              preferred={preferred}
              empty={words.empty}
              onMove={move}
              onChoose={choose}
            />
          ))}
        </div>
        <div className="limo-cascader-footer">
          <Button ref={cancel} size="sm" variant="secondary" onClick={() => show(false)}>
            {words.cancel}
          </Button>
        </div>
      </div>
    </Popover>
  )
}
