"use client"

import { AlertDialog as Alert } from "@base-ui/react/alert-dialog"
import { Collapsible as Disclosure } from "@base-ui/react/collapsible"
import { ContextMenu as Context } from "@base-ui/react/context-menu"
import { Menubar as Bar } from "@base-ui/react/menubar"
import { PreviewCard } from "@base-ui/react/preview-card"
import { clsx } from "clsx"
import { ChevronDown } from "lucide-react"
import { useRef, useState, type ReactElement, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Drawer, type DrawerProps } from "../overlays/surfaces.js"
import {
  ActionLabel,
  rootProps,
  type AnchoredProps,
  type FocusProps,
  type OverlayProps,
} from "../overlays/shared.js"
import { DropdownMenu, type DropdownMenuItem } from "../overlays/anchored.js"

export interface AlertDialogProps extends OverlayProps, Pick<FocusProps, "finalFocus"> {
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
}
export function AlertDialog({
  title,
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  trigger,
  className,
  style,
  finalFocus,
  ...props
}: AlertDialogProps) {
  const cancel = useRef<HTMLButtonElement>(null)
  return (
    <Alert.Root {...rootProps(props)}>
      {trigger && <Alert.Trigger render={trigger} />}
      <Alert.Portal>
        <Alert.Backdrop className="limo-backdrop" />
        <Alert.Popup
          className={clsx("limo-overlay limo-dialog", className)}
          style={style}
          initialFocus={cancel}
          finalFocus={finalFocus}
        >
          <AdaptiveHeight className="limo-surface-size" contentClassName="limo-surface-layout">
            <div>
              <Alert.Title className="limo-overlay-title">{title}</Alert.Title>
              {description && (
                <Alert.Description className="limo-overlay-description">{description}</Alert.Description>
              )}
            </div>
            {children}
            <div className="limo-overlay-footer">
              <Alert.Close ref={cancel} render={<Button variant="secondary" />}>
                {cancelLabel}
              </Alert.Close>
              <Alert.Close render={<Button variant="danger" />} onClick={onConfirm}>
                {confirmLabel}
              </Alert.Close>
            </div>
          </AdaptiveHeight>
        </Alert.Popup>
      </Alert.Portal>
    </Alert.Root>
  )
}

export interface ContextMenuProps {
  children: ReactElement
  items: readonly DropdownMenuItem[]
  onSelect?: (id: string) => void
}
export function ContextMenu({ children, items, onSelect }: ContextMenuProps) {
  const trigger = useRef<HTMLDivElement>(null)
  // The keyboard fallback below dispatches a MouseEvent. Keep its original modality.
  const [keyboard, setKeyboard] = useState(false)
  return (
    <Context.Root>
      <Context.Trigger
        ref={trigger}
        render={children}
        aria-haspopup="menu"
        onPointerDown={() => setKeyboard(false)}
        onKeyDown={(event) => {
          if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return
          event.preventDefault()
          setKeyboard(true)
          const element = event.currentTarget
          const { left, bottom } = element.getBoundingClientRect()
          const view = element.ownerDocument.defaultView
          if (view)
            element.dispatchEvent(
              new view.MouseEvent("contextmenu", {
                bubbles: true,
                cancelable: true,
                clientX: left,
                clientY: bottom,
              }),
            )
        }}
      />
      <Context.Portal>
        <Context.Positioner className="limo-positioner">
          <Context.Popup
            className="limo-overlay limo-menu"
            finalFocus={trigger}
            data-limo-instant={keyboard ? "" : undefined}
          >
            <AdaptiveHeight>
              {items.map((item) => (
                <Context.Item
                  key={item.id}
                  className="limo-action-item"
                  label={item.label}
                  disabled={item.disabled}
                  data-danger={item.danger || undefined}
                  onClick={() => {
                    item.onSelect?.()
                    onSelect?.(item.id)
                  }}
                >
                  <ActionLabel item={item} />
                </Context.Item>
              ))}
            </AdaptiveHeight>
          </Context.Popup>
        </Context.Positioner>
      </Context.Portal>
    </Context.Root>
  )
}

export interface MenubarGroup {
  id: string
  label: string
  items: readonly DropdownMenuItem[]
  disabled?: boolean
}
export interface MenubarProps {
  label: string
  menus: readonly MenubarGroup[]
  onSelect?: (id: string) => void
}
export function Menubar({ label, menus, onSelect }: MenubarProps) {
  return (
    <Bar aria-label={label} className="limo-menubar">
      {menus.map((menu) => (
        <DropdownMenu
          key={menu.id}
          trigger={
            <Button size="sm" variant="ghost" disabled={menu.disabled}>
              {menu.label}
            </Button>
          }
          items={menu.items}
          onSelect={onSelect}
        />
      ))}
    </Bar>
  )
}

export interface HoverCardProps extends AnchoredProps {
  children: ReactNode
  delay?: number
}
export function HoverCard({
  trigger,
  children,
  delay,
  side = "bottom",
  align,
  className,
  style,
  ...props
}: HoverCardProps) {
  return (
    <PreviewCard.Root {...rootProps(props)}>
      <PreviewCard.Trigger render={trigger} delay={delay} />
      <PreviewCard.Portal>
        <PreviewCard.Positioner className="limo-positioner" side={side} align={align} sideOffset={8}>
          <PreviewCard.Popup className={clsx("limo-overlay limo-popover", className)} style={style}>
            <AdaptiveHeight className="limo-surface-size" contentClassName="limo-surface-layout">
              {children}
            </AdaptiveHeight>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  )
}

export interface CollapsibleProps extends Pick<
  OverlayProps,
  "open" | "defaultOpen" | "onOpenChange" | "className"
> {
  label: ReactNode
  children: ReactNode
  disabled?: boolean
}
export function Collapsible({ label, children, className, disabled, ...props }: CollapsibleProps) {
  return (
    <Disclosure.Root
      {...rootProps(props)}
      disabled={disabled}
      className={clsx("limo-collapsible", className)}
    >
      <Disclosure.Trigger render={<Button variant="ghost" />} className="limo-collapsible-trigger">
        {label}
        <ChevronDown aria-hidden="true" size={16} />
      </Disclosure.Trigger>
      <Disclosure.Panel className="limo-collapsible-panel">
        <AdaptiveHeight>
          <div className="limo-collapsible-content">{children}</div>
        </AdaptiveHeight>
      </Disclosure.Panel>
    </Disclosure.Root>
  )
}

export type BottomSheetProps = Omit<DrawerProps, "side">
export function BottomSheet(props: BottomSheetProps) {
  return <Drawer {...props} side="bottom" />
}
