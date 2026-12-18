"use client"

import { Dialog as Modal } from "@base-ui/react/dialog"
import { Drawer as Sheet } from "@base-ui/react/drawer"
import { clsx } from "clsx"
import { X } from "lucide-react"
import { forwardRef, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { rootProps, type FocusProps, type OverlayProps } from "./shared.js"

export interface DialogProps extends OverlayProps, FocusProps {
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  closeLabel?: string
}

export interface DrawerProps extends DialogProps {
  side?: "left" | "right" | "bottom"
}

function Header({ title, description, closeLabel = "Close", drawer }: DialogProps & { drawer?: boolean }) {
  const { Title, Description, Close } = drawer ? Sheet : Modal
  return (
    <div className="limo-surface-header">
      <div>
        <Title className="limo-overlay-title">{title}</Title>
        {description != null && (
          <Description className="limo-overlay-description">{description}</Description>
        )}
      </div>
      <Close aria-label={closeLabel} className="limo-overlay-close">
        <X size={16} aria-hidden />
      </Close>
    </div>
  )
}

export const Dialog = forwardRef<HTMLDivElement, DialogProps>(function Dialog(props, ref) {
  const { trigger, className, style, children, footer } = props
  return (
    <Modal.Root {...rootProps(props)}>
      {trigger && <Modal.Trigger render={trigger} />}
      <Modal.Portal>
        <Modal.Backdrop className="limo-backdrop" />
        <Modal.Popup
          ref={ref}
          initialFocus={props.initialFocus}
          finalFocus={props.finalFocus}
          className={clsx("limo-overlay limo-dialog", className)}
          style={style}
        >
          <AdaptiveHeight className="limo-surface-size" contentClassName="limo-surface-layout">
            <Header {...props} />
            {children}
            {footer != null && <div className="limo-overlay-footer">{footer}</div>}
          </AdaptiveHeight>
        </Modal.Popup>
      </Modal.Portal>
    </Modal.Root>
  )
})

export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(function Drawer(props, ref) {
  const { trigger, side = "right", className, style, children, footer } = props
  const content = (
    <>
      <Header {...props} drawer />
      <Sheet.Content>{children}</Sheet.Content>
      {footer != null && <div className="limo-overlay-footer">{footer}</div>}
    </>
  )
  return (
    <Sheet.Root {...rootProps(props)} swipeDirection={side === "bottom" ? "down" : side}>
      {trigger && <Sheet.Trigger render={trigger} />}
      <Sheet.Portal>
        <Sheet.Backdrop className="limo-backdrop" />
        <Sheet.Viewport className="limo-drawer-viewport">
          <Sheet.Popup
            ref={ref}
            initialFocus={props.initialFocus}
            finalFocus={props.finalFocus}
            data-side={side}
            className={clsx("limo-overlay limo-drawer", className)}
            style={style}
          >
            {side === "bottom" ? (
              <AdaptiveHeight className="limo-surface-size" contentClassName="limo-surface-layout">
                {content}
              </AdaptiveHeight>
            ) : (
              content
            )}
          </Sheet.Popup>
        </Sheet.Viewport>
      </Sheet.Portal>
    </Sheet.Root>
  )
})
