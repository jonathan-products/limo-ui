"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { Plus, X } from "lucide-react"
import { useId, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"

export interface FilterBuilderField {
  id: string
  label: string
}

export type FilterOperator = "equals" | "contains" | "not-equals"

export interface FilterRule {
  field: string
  operator: FilterOperator
  value: string
}

const en = {
  contains: "Contains",
  equals: "Equals",
  "not-equals": "Does not equal",
  add: "Add filter",
  filter: "Filter ",
  field: " field",
  operator: " operator",
  value: " value",
  unknown: "Unknown field",
  removeFilter: "Remove filter ",
  choose: "Choose a view",
  removeView: "Remove view",
  newView: "New view name",
  save: "Save view",
  selection: "Selection actions",
  clear: "Clear selection",
  selected: " selected",
}
const messages = {
  en,
  "zh-CN": {
    contains: "包含",
    equals: "等于",
    "not-equals": "不等于",
    add: "添加筛选条件",
    filter: "筛选条件 ",
    field: " 字段",
    operator: " 运算符",
    value: " 值",
    unknown: "未知字段",
    removeFilter: "移除筛选条件 ",
    choose: "选择视图",
    removeView: "移除视图",
    newView: "新视图名称",
    save: "保存视图",
    selection: "批量操作",
    clear: "清除选择",
    selected: " 项已选择",
  },
} satisfies Record<LimoLocale, typeof en>

const filterOperators = [
  { value: "contains", label: "Contains" },
  { value: "equals", label: "Equals" },
  { value: "not-equals", label: "Does not equal" },
] satisfies ReadonlyArray<{ value: FilterOperator; label: string }>

export interface FilterBuilderProps {
  legend: string
  fields: readonly FilterBuilderField[]
  value?: readonly FilterRule[]
  defaultValue?: readonly FilterRule[]
  onValueChange?: (rules: FilterRule[]) => void
  addLabel?: string
  labels?: Partial<
    Record<FilterOperator, string> &
      Record<"rule" | "field" | "operator" | "value" | "remove", (index: number) => string>
  >
  className?: string
}

export function FilterBuilder({
  legend,
  fields,
  value,
  defaultValue = [],
  onValueChange,
  addLabel,
  labels,
  className,
}: FilterBuilderProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [local, setLocal] = useState(defaultValue)
  const rules = value ?? local
  function change(next: FilterRule[]) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  function update(index: number, rule: FilterRule) {
    change(rules.map((existing, ruleIndex) => (ruleIndex === index ? rule : existing)))
  }
  return (
    <fieldset className={clsx("limo-filter-builder", className)}>
      <legend className="limo-field-label">{legend}</legend>
      <AdaptiveHeight>
        {rules.map((rule, index) => {
          const fieldLabel = labels?.rule?.(index + 1) ?? copy.filter + (index + 1)
          return (
            <div key={index} className="limo-filter-rule" role="group" aria-label={fieldLabel}>
              <select
                className="limo-data-select"
                aria-label={labels?.field?.(index + 1) ?? fieldLabel + copy.field}
                value={rule.field}
                onChange={(event) => update(index, { ...rule, field: event.currentTarget.value })}
              >
                {!fields.some(({ id }) => id === rule.field) && (
                  <option value={rule.field}>{copy.unknown}</option>
                )}
                {fields.map((field) => (
                  <option key={field.id} value={field.id}>
                    {field.label}
                  </option>
                ))}
              </select>
              <select
                className="limo-data-select"
                aria-label={labels?.operator?.(index + 1) ?? fieldLabel + copy.operator}
                value={rule.operator}
                onChange={(event) => {
                  const operator = filterOperators.find((item) => item.value === event.currentTarget.value)
                  if (operator) update(index, { ...rule, operator: operator.value })
                }}
              >
                {filterOperators.map((operator) => (
                  <option key={operator.value} value={operator.value}>
                    {labels?.[operator.value] ?? copy[operator.value]}
                  </option>
                ))}
              </select>
              <Input
                aria-label={labels?.value?.(index + 1) ?? fieldLabel + copy.value}
                value={rule.value}
                onValueChange={(next) => update(index, { ...rule, value: next })}
              />
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                aria-label={labels?.remove?.(index + 1) ?? copy.removeFilter + (index + 1)}
                onClick={() => change(rules.filter((_, ruleIndex) => ruleIndex !== index))}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>
          )
        })}
      </AdaptiveHeight>
      <Button
        size="sm"
        variant="secondary"
        disabled={!fields.length}
        onClick={() => change([...rules, { field: fields[0].id, operator: "contains", value: "" }])}
      >
        <Plus size={15} aria-hidden="true" /> {addLabel ?? copy.add}
      </Button>
    </fieldset>
  )
}

export interface SavedView {
  id: string
  label: string
  protected?: boolean
}

export interface SavedViewsProps {
  label: string
  views: readonly SavedView[]
  value?: string
  defaultValue?: string
  onValueChange?: (id: string) => void
  onSave?: (label: string) => void
  onRemove?: (id: string) => void
  className?: string
}

export function SavedViews({
  label,
  views,
  value,
  defaultValue,
  onValueChange,
  onSave,
  onRemove,
  className,
}: SavedViewsProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const id = useId()
  const [local, setLocal] = useState(defaultValue)
  const [draft, setDraft] = useState("")
  const selected = views.find((view) => view.id === (value ?? local))
  function save() {
    const name = draft.trim()
    if (!name) return
    onSave?.(name)
    setDraft("")
  }
  return (
    <AdaptiveHeight className={clsx("limo-saved-views", className)}>
      <label htmlFor={id} className="limo-field-label">
        {label}
      </label>
      <div className="limo-data-actions">
        <select
          className="limo-data-select"
          id={id}
          value={selected?.id ?? ""}
          onChange={(event) => {
            const id = event.currentTarget.value
            if (value === undefined) setLocal(id)
            onValueChange?.(id)
          }}
        >
          <option value="" disabled>
            {copy.choose}
          </option>
          {views.map((view) => (
            <option key={view.id} value={view.id}>
              {view.label}
            </option>
          ))}
        </select>
        {onRemove && selected && !selected.protected && (
          <Button size="sm" variant="ghost" onClick={() => onRemove(selected.id)}>
            {copy.removeView}
          </Button>
        )}
      </div>
      {onSave && (
        <div className="limo-data-actions">
          <Input
            aria-label={copy.newView}
            placeholder={copy.newView}
            value={draft}
            onValueChange={setDraft}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return
              event.preventDefault()
              save()
            }}
          />
          <Button size="sm" variant="secondary" disabled={!draft.trim()} onClick={save}>
            {copy.save}
          </Button>
        </div>
      )}
    </AdaptiveHeight>
  )
}

export interface BulkAction {
  id: string
  label: ReactNode
  onSelect: () => void
  disabled?: boolean
  danger?: boolean
}

export interface BulkActionBarProps {
  count: number
  actions: readonly BulkAction[]
  label?: string
  formatCount?: (count: number) => ReactNode
  onClear?: () => void
  className?: string
}

export function BulkActionBar({
  count,
  actions,
  label,
  formatCount,
  onClear,
  className,
}: BulkActionBarProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const bar =
    Number.isFinite(count) && count > 0 ? (
      <div
        role="group"
        aria-label={label ?? copy.selection}
        className={clsx("limo-bulk-actions", className)}
      >
        <span role="status">{formatCount ? formatCount(count) : count + copy.selected}</span>
        {actions.map((action) => (
          <Button
            key={action.id}
            size="sm"
            variant={action.danger ? "danger" : "secondary"}
            disabled={action.disabled}
            onClick={action.onSelect}
          >
            {action.label}
          </Button>
        ))}
        {onClear && (
          <Button size="sm" variant="ghost" onClick={onClear}>
            {copy.clear}
          </Button>
        )}
      </div>
    ) : null
  return <AdaptiveHeight>{bar}</AdaptiveHeight>
}
