"use client"

import { Button as BaseButton } from "@base-ui/react/button"
import { Toggle as BaseToggle } from "@base-ui/react/toggle"
import { clsx } from "clsx"
import { forwardRef, type ComponentPropsWithoutRef } from "react"
import { Spinner } from "./status.js"

export type ControlSize = "sm" | "md" | "lg"

export interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "accent"
  size?: ControlSize
  /** Keep the button's label and width while preventing additional clicks. */
  loading?: boolean
  /** Keep a pending action in the tab order. Explicit disabled still takes precedence. */
  focusableWhileLoading?: boolean
  /** Use a square hit target. Include an aria-label if the icon has no text. */
  iconOnly?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    focusableWhileLoading = false,
    iconOnly,
    className,
    disabled,
    type = "button",
    children,
    ...props
  },
  ref,
) {
  return (
    <BaseButton
      {...props}
      ref={ref}
      type={type}
      className={clsx("limo-button", className)}
      data-size={size}
      data-variant={variant}
      data-icon-only={iconOnly || undefined}
      disabled={disabled || loading}
      focusableWhenDisabled={focusableWhileLoading && loading && !disabled}
      aria-busy={loading || props["aria-busy"]}
      data-loading={loading || undefined}
    >
      {loading ? (
        <>
          <span className="limo-button-label">{children}</span>
          <Spinner aria-hidden="true" />
        </>
      ) : (
        children
      )}
    </BaseButton>
  )
})

export interface ToggleProps extends ComponentPropsWithoutRef<"button"> {
  pressed?: boolean
  defaultPressed?: boolean
  onPressedChange?: (pressed: boolean) => void
  size?: ControlSize
}

export const Toggle = forwardRef<HTMLButtonElement, ToggleProps>(function Toggle(
  { size = "md", className, type = "button", value, ...props },
  ref,
) {
  return (
    <BaseToggle
      {...props}
      type={type}
      ref={ref}
      className={clsx("limo-toggle", className)}
      data-size={size}
      value={value === undefined ? undefined : String(value)}
    />
  )
})
