"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { ArrowDownLeft, ChevronRight } from "lucide-react"
import type { LimoLocale } from "../locale.js"
import { useRowSelection } from "../useRowSelection.js"
import type { FilterBuilderField, FilterOperator, FilterRule } from "./data-views.js"

export interface PowerSearchOption {
  /** Stable value passed back to the host, independent of the displayed label. */
  value: string
  label: string
  icon?: ReactNode
}

export interface PowerSearchField extends FilterBuilderField {
  icon?: ReactNode
  /** Omit for a free-text filter. An empty array offers no values. */
  options?: readonly PowerSearchOption[]
}

export type Draft = {
  field?: string
  operator?: FilterOperator
  query: string
  editing?: { index: number; rule: FilterRule }
}

const english = {
  equals: "is",
  "not-equals": "is not",
  contains: "contains",
  edit: "Edit",
  remove: "Remove",
  clear: "Clear all filters",
  back: "Previous step",
  cancel: "Cancel filter",
  fields: "Choose a field",
  operators: "Choose an operator",
  values: "Choose a value",
  input: "Enter a value",
  matches: "No matches",
  empty: "No filters available",
  suggestions: "Filter suggestions",
}
export const searchCopy = {
  en: english,
  "zh-CN": {
    equals: "是",
    "not-equals": "不是",
    contains: "包含",
    edit: "编辑",
    remove: "移除",
    clear: "清空筛选条件",
    back: "返回上一步",
    cancel: "取消筛选",
    fields: "选择字段",
    operators: "选择运算符",
    values: "选择一个值",
    input: "输入筛选值",
    matches: "没有匹配项",
    empty: "暂无筛选条件",
    suggestions: "筛选建议",
  },
} satisfies Record<LimoLocale, typeof english>

export type Suggestion = {
  text: string
  icon?: ReactNode
  next: { field: string; operator?: FilterOperator } | FilterRule
}

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
const same = (a: FilterRule, b: FilterRule) =>
  a.field === b.field && a.operator === b.operator && a.value === b.value

export function describeRule(rule: FilterRule, field: PowerSearchField | undefined, copy: typeof english) {
  const option = field?.options?.find((item) => item.value === rule.value)
  return [field?.label ?? rule.field, copy[rule.operator], option?.label ?? rule.value].join(" ")
}

export function getSuggestions(
  fields: readonly PowerSearchField[],
  rules: readonly FilterRule[],
  draft: Draft,
  copy: typeof english,
) {
  const value = draft.query.trim()
  const query = fold(value)
  const matches = (label: string) => fold(label).includes(query)
  const selected = fields.find((field) => field.id === draft.field)
  const choices: Suggestion[] = []
  function offer(field: PowerSearchField, operator: FilterOperator, option: PowerSearchOption) {
    const next = { field: field.id, operator, value: option.value }
    if (rules.some((rule, index) => index !== draft.editing?.index && same(rule, next))) return
    choices.push({
      text: selected && field.options ? option.label : describeRule(next, field, copy),
      icon: option.icon ?? field.icon,
      next,
    })
  }
  if (selected && !draft.operator) {
    const operators: FilterOperator[] = selected.options
      ? ["equals", "not-equals"]
      : ["contains", "equals", "not-equals"]
    for (const operator of operators) {
      if (matches(copy[operator]))
        choices.push({ text: copy[operator], next: { field: selected.id, operator } })
    }
    return choices
  }
  if (!selected) {
    for (const field of fields) {
      if (matches(field.label))
        choices.push({ text: field.label, icon: field.icon, next: { field: field.id } })
    }
    if (!value) return choices
  }
  const candidates = selected ? [selected] : fields
  for (const field of candidates) {
    for (const item of field.options ?? []) {
      if (matches(item.label)) offer(field, draft.operator ?? "equals", item)
    }
  }
  for (const field of candidates) {
    if (!field.options && value) offer(field, draft.operator ?? "contains", { value, label: value })
  }
  return choices
}

interface SuggestionsProps {
  id: string
  label: string
  choices: readonly Suggestion[]
  active: number
  highlight: (index: number) => void
  choose: (item: Suggestion) => void
}

export function Suggestions({ id, label, choices, active, highlight, choose }: SuggestionsProps) {
  const list = useRef<HTMLDivElement>(null)
  useRowSelection(list, '[aria-selected="true"]', String(active), choices)
  useEffect(() => {
    const el = list.current?.children[active] as HTMLElement | undefined
    const root = list.current
    if (!el || !root) return
    if (el.offsetTop < root.scrollTop) root.scrollTop = el.offsetTop
    else if (el.offsetTop + el.offsetHeight > root.scrollTop + root.clientHeight)
      root.scrollTop = el.offsetTop + el.offsetHeight - root.clientHeight
  }, [active, choices])
  return (
    <div id={id} ref={list} role="listbox" aria-label={label} className="limo-power-options">
      {choices.map((item, index) => (
        <div
          key={index}
          role="option"
          id={id + "-" + index}
          aria-selected={index === active}
          onMouseDown={(event) => event.preventDefault()}
          onPointerMove={(event) => {
            if (event.pointerType === "mouse") highlight(index)
          }}
          onClick={() => choose(item)}
        >
          {item.icon && <span aria-hidden>{item.icon}</span>}
          <span>{item.text}</span>
          {"value" in item.next ? (
            <ArrowDownLeft aria-hidden size={15} />
          ) : (
            <ChevronRight aria-hidden size={15} />
          )}
        </div>
      ))}
    </div>
  )
}
