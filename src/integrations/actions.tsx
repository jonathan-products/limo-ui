"use client"

import { AlertDialog as Alert } from "@base-ui/react/alert-dialog"
import { useRef, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const messages = {
  en: { cancel: "Cancel", failure: "Could not complete this action. Try again." },
  "zh-CN": { cancel: "取消", failure: "无法完成此操作，请重试。" },
} satisfies Record<LimoLocale, { cancel: string; failure: string }>

type ActionState = "idle" | "pending" | "complete" | "failed"

export function useIntegrationAction() {
  const active = useRef(false)
  const [state, setState] = useState<ActionState>("idle")
  async function run(action: () => void | Promise<void>) {
    if (active.current) return false
    active.current = true
    setState("pending")
    try {
      await action()
      setState("complete")
      return true
    } catch {
      setState("failed")
      return false
    } finally {
      active.current = false
    }
  }
  return {
    state,
    run,
    clear: () => {
      if (!active.current) setState("idle")
    },
  }
}

export function SettingsConfirmation({
  title,
  description,
  triggerLabel,
  confirmLabel,
  onConfirm,
}: {
  title: string
  description: ReactNode
  triggerLabel: string
  confirmLabel: string
  onConfirm: () => void | Promise<void>
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [open, setOpen] = useState(false)
  const cancel = useRef<HTMLButtonElement>(null)
  const action = useIntegrationAction()
  const pending = action.state === "pending"
  async function confirm() {
    if (await action.run(onConfirm)) setOpen(false)
  }

  return (
    <Alert.Root
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        if (next) action.clear()
        setOpen(next)
      }}
    >
      <Alert.Trigger render={<Button size="sm" variant="ghost" />}>{triggerLabel}</Alert.Trigger>
      <Alert.Portal>
        <Alert.Backdrop className="limo-backdrop" />
        <Alert.Popup className="limo-overlay limo-dialog" initialFocus={cancel}>
          <AdaptiveHeight className="limo-surface-size" contentClassName="limo-surface-layout">
            <div>
              <Alert.Title className="limo-overlay-title">{title}</Alert.Title>
              <Alert.Description className="limo-overlay-description">{description}</Alert.Description>
            </div>
            {action.state === "failed" && (
              <p className="limo-integration-error" role="alert">
                {copy.failure}
              </p>
            )}
            <div className="limo-overlay-footer">
              <Alert.Close ref={cancel} render={<Button variant="secondary" disabled={pending} />}>
                {copy.cancel}
              </Alert.Close>
              <Button variant="danger" loading={pending} onClick={confirm}>
                {confirmLabel}
              </Button>
            </div>
          </AdaptiveHeight>
        </Alert.Popup>
      </Alert.Portal>
    </Alert.Root>
  )
}
