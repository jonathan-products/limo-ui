"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox"
import { Radio } from "@base-ui/react/radio"
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group"
import { Select as BaseSelect } from "@base-ui/react/select"
import { Switch as BaseSwitch } from "@base-ui/react/switch"
import { clsx } from "clsx"
import { Check, ChevronDown, Minus } from "lucide-react"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { usePopupMotion } from "../usePopupMotion.js"
import type { ControlSize } from "./actions.js"

type CheckableProps<T> = Omit<T, "render" | "className" | "children" | "nativeButton"> & {
  label?: ReactNode
  className?: string
}

function WithLabel({ label, children }: { label?: ReactNode; children: ReactNode }) {
  return label == null ? (
    children
  ) : (
    <label className="limo-check-label">
      {children}
      {label}
    </label>
  )
}

export type SwitchProps = CheckableProps<BaseSwitch.Root.Props>

export const Switch = forwardRef<HTMLSpanElement, SwitchProps>(function Switch(
  { label, className, ...props },
  ref,
) {
  return (
    <WithLabel label={label}>
      <BaseSwitch.Root {...props} ref={ref} className={clsx("limo-switch", className)}>
        <BaseSwitch.Thumb className="limo-switch-thumb" />
      </BaseSwitch.Root>
    </WithLabel>
  )
})

export type CheckboxProps = CheckableProps<BaseCheckbox.Root.Props>

export const Checkbox = forwardRef<HTMLSpanElement, CheckboxProps>(function Checkbox(
  { label, className, ...props },
  ref,
) {
  const Icon = props.indeterminate ? Minus : Check
  return (
    <WithLabel label={label}>
      <BaseCheckbox.Root {...props} ref={ref} className={clsx("limo-checkbox", className)}>
        <BaseCheckbox.Indicator className="limo-checkbox-icon">
          <Icon size={13} strokeWidth={3} aria-hidden="true" />
        </BaseCheckbox.Indicator>
      </BaseCheckbox.Root>
    </WithLabel>
  )
})

export interface ChoiceOption {
  value: string
  label: ReactNode
  disabled?: boolean
}

export interface RadioGroupProps extends Omit<
  BaseRadioGroup.Props<string>,
  "className" | "render" | "children"
> {
  options: readonly ChoiceOption[]
  className?: string
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { className, options, ...props },
  ref,
) {
  return (
    <BaseRadioGroup<string> {...props} ref={ref} className={clsx("limo-radio-group", className)}>
      {options.map(({ value, label, disabled }) => (
        <label key={value} className="limo-check-label">
          <Radio.Root className="limo-radio" value={value} disabled={disabled}>
            <Radio.Indicator className="limo-radio-dot" />
          </Radio.Root>
          {label}
        </label>
      ))}
    </BaseRadioGroup>
  )
})

export interface SelectProps extends Omit<
  ComponentPropsWithoutRef<"button">,
  "children" | "value" | "defaultValue" | "type" | "onChange"
> {
  options: readonly ChoiceOption[]
  placeholder?: ReactNode
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string) => void
  size?: ControlSize
  readOnly?: boolean
  required?: boolean
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  popupAlign?: BaseSelect.Positioner.Props["align"]
}

function splitSelectProps({
  value,
  defaultValue,
  disabled,
  name,
  form,
  id,
  open,
  defaultOpen,
  onOpenChange,
  required,
  readOnly,
  ...trigger
}: SelectProps) {
  return {
    root: {
      value,
      defaultValue,
      disabled,
      name,
      form,
      id,
      open,
      defaultOpen,
      onOpenChange,
      required,
      readOnly,
    },
    trigger,
  }
}

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(props, ref) {
  const { root, trigger } = splitSelectProps(props)
  const { options, placeholder, onValueChange, size = "md", popupAlign, className, ...button } = trigger
  const { change, instant } = usePopupMotion(root.onOpenChange)
  return (
    <BaseSelect.Root<string>
      {...root}
      onOpenChange={change}
      items={options}
      onValueChange={(next) => {
        if (next !== null) onValueChange?.(next)
      }}
    >
      <BaseSelect.Trigger
        {...button}
        ref={ref}
        className={clsx("limo-select", className)}
        data-size={size}
        data-limo-instant={instant}
      >
        <BaseSelect.Value className="limo-select-value" placeholder={placeholder} />
        <BaseSelect.Icon className="limo-select-icon">
          <ChevronDown size={15} aria-hidden="true" />
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="limo-select-positioner"
          align={popupAlign}
          sideOffset={5}
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup className="limo-select-popup" data-limo-instant={instant}>
            <AdaptiveHeight>
              <BaseSelect.List className="limo-select-list">
                {options.map(({ value, label, disabled }) => (
                  <BaseSelect.Item
                    key={value}
                    value={value}
                    disabled={disabled}
                    className="limo-select-item"
                  >
                    <BaseSelect.ItemText>{label}</BaseSelect.ItemText>
                    <BaseSelect.ItemIndicator className="limo-select-icon">
                      <Check size={15} aria-hidden="true" />
                    </BaseSelect.ItemIndicator>
                  </BaseSelect.Item>
                ))}
              </BaseSelect.List>
            </AdaptiveHeight>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  )
})
