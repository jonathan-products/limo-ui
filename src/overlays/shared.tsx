"use client"

import type { CSSProperties, ReactElement, ReactNode, RefObject } from "react"

export interface OverlayProps {
  /** A button or a component forwarding props and a ref to a button. */
  trigger?: ReactElement
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Styles are applied to the visible popup. */
  className?: string
  style?: CSSProperties
}

export interface AnchoredProps extends OverlayProps {
  trigger: ReactElement
  side?: "top" | "right" | "bottom" | "left"
  align?: "start" | "center" | "end"
}

export interface FocusProps {
  /** Move focus to a specific field when the popup opens. */
  initialFocus?: RefObject<HTMLElement | null>
  /** Override the default return target if the trigger will disappear. */
  finalFocus?: RefObject<HTMLElement | null>
}

export function rootProps({ open, defaultOpen, onOpenChange }: OverlayProps) {
  return { open, defaultOpen, onOpenChange: (next: boolean) => onOpenChange?.(next) }
}

export interface ActionItem {
  /** Must be unique within the menu or palette. */
  id: string
  label: string
  icon?: ReactNode
  /** An optional display hint. Keybindings are managed by your application. */
  shortcut?: string
  disabled?: boolean
  onSelect?: () => void
}

export function ActionLabel({ item }: { item: ActionItem }) {
  return (
    <>
      {item.icon}
      <span>{item.label}</span>
      {item.shortcut && <kbd>{item.shortcut}</kbd>}
    </>
  )
}
