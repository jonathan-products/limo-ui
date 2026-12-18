"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Field as BaseField } from "@base-ui/react/field"
import { Input as BaseInput } from "@base-ui/react/input"
import { Slider as BaseSlider } from "@base-ui/react/slider"
import { clsx } from "clsx"
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from "react"
import type { ControlSize } from "./actions.js"

export interface InputProps extends Omit<ComponentPropsWithoutRef<"input">, "size"> {
  size?: ControlSize
  onValueChange?: (value: string) => void
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = "md", className, ...props },
  ref,
) {
  return <BaseInput {...props} ref={ref} className={clsx("limo-input", className)} data-size={size} />
})

export interface TextareaProps extends ComponentPropsWithoutRef<"textarea"> {
  onValueChange?: (value: string) => void
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, value, defaultValue, disabled, required, id, name, onValueChange, ...props },
  ref,
) {
  return (
    <BaseField.Control
      ref={ref}
      render={<textarea {...props} />}
      className={clsx("limo-textarea", className)}
      id={id}
      name={name}
      required={required}
      disabled={disabled}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange}
    />
  )
})

export interface FieldProps extends Omit<BaseField.Root.Props, "className" | "render" | "invalid"> {
  label: ReactNode
  description?: ReactNode
  error?: ReactNode
  className?: string
}

export const Field = forwardRef<HTMLDivElement, FieldProps>(function Field(
  { label, description, error, children, className, ...props },
  ref,
) {
  return (
    <BaseField.Root
      {...props}
      invalid={error ? true : undefined}
      ref={ref}
      className={clsx("limo-field", className)}
    >
      <AdaptiveHeight contentClassName="limo-field-content">
        <BaseField.Label className="limo-field-label">{label}</BaseField.Label>
        {children}
        {description != null && (
          <BaseField.Description className="limo-field-hint">{description}</BaseField.Description>
        )}
        <BaseField.Error
          className="limo-field-error"
          {...(error ? { match: true, children: error } : {})}
        />
      </AdaptiveHeight>
    </BaseField.Root>
  )
})

export interface SliderProps extends Omit<
  BaseSlider.Root.Props<number>,
  "className" | "children" | "render" | "orientation"
> {
  label?: ReactNode
  className?: string
}

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  { label, className, "aria-label": name, "aria-labelledby": labelledBy, ...props },
  ref,
) {
  return (
    <BaseSlider.Root<number> {...props} ref={ref} className={clsx("limo-slider", className)}>
      {label != null && <BaseSlider.Label>{label}</BaseSlider.Label>}
      <BaseSlider.Control className="limo-slider-control">
        <BaseSlider.Track className="limo-slider-track">
          <BaseSlider.Indicator className="limo-slider-indicator" />
          <BaseSlider.Thumb aria-label={name} aria-labelledby={labelledBy} className="limo-slider-thumb" />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  )
})
