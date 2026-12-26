"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox"
import { Radio } from "@base-ui/react/radio"
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group"
import { Select as BaseSelect } from "@base-ui/react/select"
import { Switch as BaseSwitch } from "@base-ui/react/switch"
import { clsx } from "clsx"
import { Check, ChevronDown, Minus } from "lucide-react"
import { forwardRef, useId, type ComponentPropsWithoutRef, type ReactNode } from "react"
import { usePopupMotion } from "../usePopupMotion.js"
import type { ControlSize } from "./actions.js"

type CheckableProps<T> = Omit<T, "render" | "className" | "children" | "nativeButton"> & {
  label?: ReactNode
  /** Supporting text announced separately from the label. */
  description?: string
  className?: string
}

interface ChoiceLabelProps {
  label?: ReactNode
  description?: string
  describedBy?: string
  position?: "start" | "end"
  children: (descriptionIds?: string) => ReactNode
}

function WithLabel({ label, description, describedBy, position, children }: ChoiceLabelProps) {
  const id = useId()
  const ids = description ? [describedBy, id].filter(Boolean).join(" ") : describedBy
  const hint = description && (
    <span id={id} className="limo-choice-hint" aria-hidden="true">
      {description}
    </span>
  )
  // Keep the control in the same slot when an ARIA-named choice gains or loses help text.
  if (label == null)
    return (
      <>
        {children(ids)}
        {hint}
      </>
    )
  return (
    <label className="limo-check-label" data-label-position={position}>
      {children(ids)}
      {description ? (
        <span className="limo-choice-copy">
          {label}
          {/* Only the explicit description reference should include this in accessible text. */}
          {hint}
        </span>
      ) : (
        label
      )}
    </label>
  )
}

export type SwitchProps = CheckableProps<BaseSwitch.Root.Props> & {
  /** Place the label at the inline start for a trailing settings switch. */
  labelPosition?: "start" | "end"
}

export const Switch = forwardRef<HTMLSpanElement, SwitchProps>(function Switch(
  { label, labelPosition, description, className, ...props },
  ref,
) {
  return (
    <WithLabel
      label={label}
      position={labelPosition}
      description={description}
      describedBy={props["aria-describedby"]}
    >
      {(ids) => (
        <BaseSwitch.Root
          {...props}
          aria-describedby={ids}
          ref={ref}
          className={clsx("limo-switch", className)}
        >
          <BaseSwitch.Thumb className="limo-switch-thumb" />
        </BaseSwitch.Root>
      )}
    </WithLabel>
  )
})

export type CheckboxProps = CheckableProps<BaseCheckbox.Root.Props>

export const Checkbox = forwardRef<HTMLSpanElement, CheckboxProps>(function Checkbox(
  { label, description, className, ...props },
  ref,
) {
  const Icon = props.indeterminate ? Minus : Check
  return (
    <WithLabel label={label} description={description} describedBy={props["aria-describedby"]}>
      {(ids) => (
        <BaseCheckbox.Root
          {...props}
          aria-describedby={ids}
          ref={ref}
          className={clsx("limo-checkbox", className)}
        >
          <BaseCheckbox.Indicator className="limo-checkbox-icon">
            <Icon size={13} strokeWidth={3} aria-hidden="true" />
          </BaseCheckbox.Indicator>
        </BaseCheckbox.Root>
      )}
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
  options: readonly (ChoiceOption & { description?: string })[]
  className?: string
}

export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { className, options, ...props },
  ref,
) {
  return (
    <BaseRadioGroup<string> {...props} ref={ref} className={clsx("limo-radio-group", className)}>
      {options.map(({ value, label, description, disabled }) => (
        <WithLabel key={value} label={label} description={description}>
          {(ids) => (
            <Radio.Root className="limo-radio" value={value} disabled={disabled} aria-describedby={ids}>
              <Radio.Indicator className="limo-radio-dot" />
            </Radio.Root>
          )}
        </WithLabel>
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
