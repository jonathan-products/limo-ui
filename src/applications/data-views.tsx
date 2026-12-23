"use client"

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
  addLabel = "Add filter",
  labels,
  className,
}: FilterBuilderProps) {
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
          const fieldLabel = labels?.rule?.(index + 1) ?? "Filter " + (index + 1)
          return (
            <div key={index} className="limo-filter-rule" role="group" aria-label={fieldLabel}>
              <select
                className="limo-data-select"
                aria-label={labels?.field?.(index + 1) ?? fieldLabel + " field"}
                value={rule.field}
                onChange={(event) => update(index, { ...rule, field: event.currentTarget.value })}
              >
                {!fields.some(({ id }) => id === rule.field) && (
                  <option value={rule.field}>Unknown field</option>
                )}
                {fields.map((field) => (
                  <option key={field.id} value={field.id}>
                    {field.label}
                  </option>
                ))}
              </select>
              <select
                className="limo-data-select"
                aria-label={labels?.operator?.(index + 1) ?? fieldLabel + " operator"}
                value={rule.operator}
                onChange={(event) => {
                  const operator = filterOperators.find((item) => item.value === event.currentTarget.value)
                  if (operator) update(index, { ...rule, operator: operator.value })
                }}
              >
                {filterOperators.map((operator) => (
                  <option key={operator.value} value={operator.value}>
                    {labels?.[operator.value] ?? operator.label}
                  </option>
                ))}
              </select>
              <Input
                aria-label={labels?.value?.(index + 1) ?? fieldLabel + " value"}
                value={rule.value}
                onValueChange={(next) => update(index, { ...rule, value: next })}
              />
              <Button
                size="sm"
                variant="ghost"
                iconOnly
                aria-label={labels?.remove?.(index + 1) ?? "Remove filter " + (index + 1)}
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
        <Plus size={15} aria-hidden="true" /> {addLabel}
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
            Choose a view
          </option>
          {views.map((view) => (
            <option key={view.id} value={view.id}>
              {view.label}
            </option>
          ))}
        </select>
        {onRemove && selected && !selected.protected && (
          <Button size="sm" variant="ghost" onClick={() => onRemove(selected.id)}>
            Remove view
          </Button>
        )}
      </div>
      {onSave && (
        <div className="limo-data-actions">
          <Input
            aria-label="New view name"
            placeholder="New view name"
            value={draft}
            onValueChange={setDraft}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) return
              event.preventDefault()
              save()
            }}
          />
          <Button size="sm" variant="secondary" disabled={!draft.trim()} onClick={save}>
            Save view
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

const selectedCount = (count: number) => count + " selected"

export function BulkActionBar({
  count,
  actions,
  label = "Selection actions",
  formatCount = selectedCount,
  onClear,
  className,
}: BulkActionBarProps) {
  const bar =
    Number.isFinite(count) && count > 0 ? (
      <div role="group" aria-label={label} className={clsx("limo-bulk-actions", className)}>
        <span role="status">{formatCount(count)}</span>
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
            Clear selection
          </Button>
        )}
      </div>
    ) : null
  return <AdaptiveHeight>{bar}</AdaptiveHeight>
}
