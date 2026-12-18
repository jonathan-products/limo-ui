"use client"

import { Autocomplete as BaseAutocomplete } from "@base-ui/react/autocomplete"
import { Combobox as BaseCombobox } from "@base-ui/react/combobox"
import { clsx } from "clsx"
import { Check, ChevronDown, X } from "lucide-react"
import { useId, type ReactNode } from "react"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { usePopupMotion } from "../usePopupMotion.js"

export * from "./selection-actions.js"

export interface SelectionOption {
  value: string
  label: string
  disabled?: boolean
}

export interface ListboxProps {
  label: ReactNode
  options: readonly SelectionOption[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  rows?: number
  name?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

export function Listbox({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  rows = 5,
  name,
  disabled,
  required,
  className,
}: ListboxProps) {
  return (
    <label className={clsx("limo-selection-field", className)}>
      <span className="limo-field-label">{label}</span>
      <select
        className="limo-listbox"
        size={Number.isFinite(rows) ? Math.max(2, Math.floor(rows)) : 5}
        name={name}
        disabled={disabled}
        required={required}
        value={value}
        defaultValue={defaultValue}
        onChange={(event) => onValueChange?.(event.currentTarget.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

interface SearchableOptions {
  label: ReactNode
  placeholder?: string
  emptyMessage?: ReactNode
  name?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

export interface ComboboxProps extends SearchableOptions {
  options: readonly SelectionOption[]
  value?: string | null
  defaultValue?: string
  onValueChange?: (value: string | null) => void
}

const equalOption = (a: SelectionOption, b: SelectionOption) => a.value === b.value

function OptionsPopup({
  emptyMessage = "No matching options",
  instant,
}: {
  emptyMessage?: ReactNode
  instant?: string
}) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner sideOffset={5} align="start" className="limo-selection-positioner">
        <BaseCombobox.Popup className="limo-selection-popup" data-limo-instant={instant}>
          <AdaptiveHeight>
            <BaseCombobox.Empty className="limo-selection-empty">{emptyMessage}</BaseCombobox.Empty>
            <BaseCombobox.List className="limo-selection-list">
              {(option: SelectionOption) => (
                <BaseCombobox.Item
                  key={option.value}
                  value={option}
                  disabled={option.disabled}
                  className="limo-selection-option"
                >
                  {option.label}
                  <BaseCombobox.ItemIndicator>
                    <Check aria-hidden="true" size={16} />
                  </BaseCombobox.ItemIndicator>
                </BaseCombobox.Item>
              )}
            </BaseCombobox.List>
          </AdaptiveHeight>
        </BaseCombobox.Popup>
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  )
}

export function Combobox({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  emptyMessage,
  className,
  ...props
}: ComboboxProps) {
  const id = useId()
  const { change, instant } = usePopupMotion()
  return (
    <BaseCombobox.Root<SelectionOption>
      {...props}
      onOpenChange={change}
      items={options}
      value={value === undefined ? undefined : (options.find((option) => option.value === value) ?? null)}
      defaultValue={options.find((option) => option.value === defaultValue)}
      onValueChange={(option) => onValueChange?.(option?.value ?? null)}
      isItemEqualToValue={equalOption}
    >
      <div className={clsx("limo-selection-field", className)}>
        <label id={id + "-label"} htmlFor={id} className="limo-field-label">
          {label}
        </label>
        <div className="limo-selection-anchor">
          <BaseCombobox.Input id={id} className="limo-input" placeholder={placeholder} />
          <BaseCombobox.Trigger
            className="limo-selection-trigger"
            data-limo-instant={instant}
            aria-label="Show options"
          >
            <ChevronDown size={15} aria-hidden="true" />
          </BaseCombobox.Trigger>
        </div>
      </div>
      <OptionsPopup emptyMessage={emptyMessage} instant={instant} />
    </BaseCombobox.Root>
  )
}

export interface AutocompleteProps extends SearchableOptions {
  options: readonly string[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSelect?: (option: string) => void
}

export function Autocomplete({
  label,
  options,
  placeholder,
  emptyMessage = "No matching suggestions",
  className,
  onSelect,
  ...props
}: AutocompleteProps) {
  const id = useId()
  const { change, instant } = usePopupMotion()
  return (
    <BaseAutocomplete.Root<string> items={options} onOpenChange={change} openOnInputClick {...props}>
      <div className={clsx("limo-selection-field", className)}>
        <label htmlFor={id} className="limo-field-label">
          {label}
        </label>
        <BaseAutocomplete.Input id={id} className="limo-input" placeholder={placeholder} />
      </div>
      <BaseAutocomplete.Portal>
        <BaseAutocomplete.Positioner sideOffset={5} align="start" className="limo-selection-positioner">
          <BaseAutocomplete.Popup className="limo-selection-popup" data-limo-instant={instant}>
            <AdaptiveHeight>
              <BaseAutocomplete.Empty className="limo-selection-empty">
                {emptyMessage}
              </BaseAutocomplete.Empty>
              <BaseAutocomplete.List className="limo-selection-list">
                {(option: string) => (
                  <BaseAutocomplete.Item
                    key={option}
                    value={option}
                    className="limo-selection-option"
                    onClick={() => onSelect?.(option)}
                  >
                    {option}
                  </BaseAutocomplete.Item>
                )}
              </BaseAutocomplete.List>
            </AdaptiveHeight>
          </BaseAutocomplete.Popup>
        </BaseAutocomplete.Positioner>
      </BaseAutocomplete.Portal>
    </BaseAutocomplete.Root>
  )
}

export interface MultiSelectProps extends SearchableOptions {
  options: readonly SelectionOption[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
  removeLabel?: (option: SelectionOption) => string
}

const defaultRemoveLabel = (option: SelectionOption) => "Remove " + option.label

function selectedOptions(options: readonly SelectionOption[], ids: readonly string[] | undefined) {
  return ids?.flatMap((id) => options.find((option) => option.value === id) ?? [])
}

export function MultiSelect({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder,
  emptyMessage,
  className,
  removeLabel = defaultRemoveLabel,
  disabled,
  ...props
}: MultiSelectProps) {
  const id = useId()
  const { change, instant } = usePopupMotion()
  return (
    <BaseCombobox.Root<SelectionOption, true>
      {...props}
      multiple
      disabled={disabled}
      onOpenChange={change}
      items={options}
      value={selectedOptions(options, value)}
      defaultValue={selectedOptions(options, defaultValue)}
      isItemEqualToValue={equalOption}
      onValueChange={(selected) => onValueChange?.(selected.map((option) => option.value))}
    >
      <div className={clsx("limo-selection-field", className)}>
        <label id={id + "-label"} htmlFor={id} className="limo-field-label">
          {label}
        </label>
        <BaseCombobox.Chips
          aria-labelledby={id + "-label"}
          className="limo-multi-select"
          aria-disabled={disabled || undefined}
        >
          <AdaptiveHeight contentClassName="limo-multi-values">
            <BaseCombobox.Value>
              {(selected: SelectionOption[]) =>
                selected.map((option) => (
                  <BaseCombobox.Chip key={option.value} className="limo-selection-chip">
                    {option.label}
                    <BaseCombobox.ChipRemove
                      aria-label={removeLabel(option)}
                      disabled={disabled}
                      className="limo-selection-chip-remove"
                    >
                      <X size={14} aria-hidden="true" />
                    </BaseCombobox.ChipRemove>
                  </BaseCombobox.Chip>
                ))
              }
            </BaseCombobox.Value>
            <BaseCombobox.Input id={id} className="limo-multi-select-input" placeholder={placeholder} />
          </AdaptiveHeight>
          <BaseCombobox.Trigger
            className="limo-selection-trigger"
            data-limo-instant={instant}
            aria-label="Show options"
          >
            <ChevronDown size={15} aria-hidden="true" />
          </BaseCombobox.Trigger>
        </BaseCombobox.Chips>
      </div>
      <OptionsPopup emptyMessage={emptyMessage} instant={instant} />
    </BaseCombobox.Root>
  )
}
