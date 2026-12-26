"use client"

import { clsx } from "clsx"
import type { LucideIcon } from "lucide-react"
import { useId, useMemo, useRef, type KeyboardEvent } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale } from "../locale.js"
import { useRowSelection } from "../useRowSelection.js"

export interface SelectableCardOption {
  /** Stable identifier and submitted value. The first occurrence wins. */
  value: string
  label: string
  description?: string
  icon?: LucideIcon
  disabled?: boolean
}

export type SelectableCardGroupProps = {
  label: string
  /** Use a unique name in the owning form or among radios without a form. */
  name: string
  options: readonly SelectableCardOption[]
  disabled?: boolean
  className?: string
} & (
  | { multiple?: false; value: string | null; onValueChange: (value: string) => void }
  | { multiple: true; value: readonly string[]; onValueChange: (value: string[]) => void }
)

interface CardProps {
  option: SelectableCardOption
  name: string
  multiple?: boolean
  disabled?: boolean
  checked: boolean
  tabIndex: number
  onChange: () => void
}

function Card({ option, name, multiple, disabled, checked, tabIndex, onChange }: CardProps) {
  const id = useId()
  const Icon = option.icon
  return (
    <label className="limo-selectable-card" data-selected={checked || undefined}>
      {Icon && <Icon size={19} strokeWidth={1.75} aria-hidden="true" />}
      <span className="limo-selectable-card-copy">
        <span id={id}>{option.label}</span>
        {option.description && <span id={id + "-detail"}>{option.description}</span>}
      </span>
      <input
        type={multiple ? "checkbox" : "radio"}
        name={name}
        value={option.value}
        tabIndex={tabIndex}
        checked={checked}
        onChange={onChange}
        disabled={disabled || option.disabled}
        aria-labelledby={id}
        aria-describedby={option.description ? id + "-detail" : undefined}
        ref={(input) => {
          // A native reset must still agree with the last value accepted by the host.
          if (input) input.defaultChecked = checked
        }}
      />
    </label>
  )
}

function uniqueOptions(options: readonly SelectableCardOption[]) {
  const byValue = new Map<string, SelectableCardOption>()
  for (const option of options) {
    if (!byValue.has(option.value)) byValue.set(option.value, option)
  }
  return [...byValue.values()]
}

// Native radio navigation can stop at a disabled last item and lose the keyboard ring.
function navigateRadios(event: KeyboardEvent<HTMLDivElement>) {
  if (event.defaultPrevented || event.nativeEvent.isComposing) return
  if (event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return
  const { key, currentTarget } = event
  if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) return
  const radios = Array.from(currentTarget.querySelectorAll<HTMLInputElement>('input[type="radio"]:enabled'))
  const index = radios.findIndex((radio) => radio === event.target)
  if (index === -1) return
  const right = getComputedStyle(currentTarget).direction === "rtl" ? "ArrowLeft" : "ArrowRight"
  const step = key === right || key === "ArrowDown" ? 1 : -1
  event.preventDefault()
  const next = radios[(index + step + radios.length) % radios.length]
  next.focus()
  if (!next.checked) next.click()
}

/** A controlled choice. Named radios share one tab stop, checkboxes remain independent. */
export function SelectableCardGroup(props: SelectableCardGroupProps) {
  const { locale } = useLimoLocale()
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const options = useMemo(() => uniqueOptions(props.options), [props.options])
  const selected = new Set(props.multiple ? props.value : [props.value])
  const entry =
    options.find((item) => !item.disabled && selected.has(item.value)) ??
    options.find((item) => !item.disabled)
  const radio = "label[data-selected]:has(input[type=radio])"
  useRowSelection(list, radio, props.multiple ? null : props.value, options)

  function request(value: string) {
    if (!props.multiple) return props.onValueChange(value)
    props.onValueChange(
      options
        .map((item) => item.value)
        .filter((item) => (item === value ? !selected.has(item) : selected.has(item))),
    )
  }

  return (
    <div
      className={clsx("limo-selectable-cards", props.className)}
      role={props.multiple ? "group" : "radiogroup"}
      aria-labelledby={id}
      aria-disabled={props.disabled || undefined}
    >
      <AdaptiveHeight>
        <div id={id} className="limo-selectable-cards-title">
          {props.label}
        </div>
        <div
          className="limo-selectable-cards-list"
          ref={list}
          onKeyDown={props.multiple ? undefined : navigateRadios}
        >
          {options.map((option) => (
            <Card
              key={option.value}
              option={option}
              name={props.name}
              multiple={props.multiple}
              disabled={props.disabled}
              checked={selected.has(option.value)}
              tabIndex={props.multiple || entry === option ? 0 : -1}
              onChange={() => request(option.value)}
            />
          ))}
          {!options.length && <span>{locale === "zh-CN" ? "暂无选项" : "No options"}</span>}
        </div>
      </AdaptiveHeight>
    </div>
  )
}
