"use client"

import { Popover as Floating } from "@base-ui/react/popover"
import { clsx } from "clsx"
import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Popover } from "./anchored.js"
import type { AnchoredProps, FocusProps } from "./shared.js"

export interface PopconfirmProps extends AnchoredProps, Pick<FocusProps, "finalFocus"> {
  title: ReactNode
  description?: ReactNode
  cancelLabel?: string
  confirmLabel?: string
  confirmVariant?: "primary" | "danger"
  /** Signals explicit confirmation once per opening. The caller owns any follow-up work. */
  onConfirm: () => void
}

export const Popconfirm = forwardRef<HTMLDivElement, PopconfirmProps>(function Popconfirm(
  {
    cancelLabel = "Cancel",
    confirmLabel = "Confirm",
    confirmVariant = "primary",
    onConfirm,
    className,
    open,
    defaultOpen = false,
    onOpenChange,
    ...popover
  },
  ref,
) {
  const cancel = useRef<HTMLButtonElement>(null)
  const confirmedThisOpening = useRef(false)
  const [confirmed, setConfirmed] = useState(false)
  const [localOpen, setLocalOpen] = useState(defaultOpen)
  const visible = open ?? localOpen

  useEffect(() => {
    if (visible) return
    confirmedThisOpening.current = false
    setConfirmed(false)
  }, [visible])

  return (
    <Popover
      {...popover}
      ref={ref}
      open={visible}
      onOpenChange={(next) => {
        if (open === undefined) setLocalOpen(next)
        onOpenChange?.(next)
      }}
      initialFocus={cancel}
      className={clsx("limo-popconfirm", className)}
    >
      <div className="limo-overlay-footer limo-popconfirm-actions">
        <Floating.Close ref={cancel} render={<Button variant="secondary" />}>
          {cancelLabel}
        </Floating.Close>
        <Floating.Close
          render={<Button variant={confirmVariant} />}
          aria-disabled={confirmed || undefined}
          onClick={(event) => {
            if (!visible || confirmedThisOpening.current) {
              event.preventBaseUIHandler()
              return
            }
            confirmedThisOpening.current = true
            setConfirmed(true)
            onConfirm()
          }}
        >
          {confirmLabel}
        </Floating.Close>
      </div>
    </Popover>
  )
})
