"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { clsx } from "clsx"
import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react"
import { Dialog } from "../overlays/surfaces.js"
import { Button, type ControlSize } from "./actions.js"

const holdMessages = {
  en: {
    confirm: "Confirm",
    cancel: "Cancel",
    release: "Release to confirm",
    instructions: "Hold until ready, then release. Use Enter or Space for a confirmation dialog.",
  },
  "zh-CN": {
    confirm: "确认",
    cancel: "取消",
    release: "松开以确认",
    instructions: "按住直至就绪后松开。按 Enter 或空格键打开确认对话框。",
  },
} satisfies Record<LimoLocale, { confirm: string; cancel: string; release: string; instructions: string }>

export interface HoldToConfirmProps {
  children: ReactNode
  onConfirm: () => void
  confirmTitle: ReactNode
  confirmDescription?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  releaseLabel?: string
  instructions?: string
  /** Hold time in milliseconds. Accepts 250–10,000. Defaults to 800. */
  duration?: number
  disabled?: boolean
  size?: ControlSize
  className?: string
}

type Hold = {
  id: number
  button: HTMLButtonElement
  readyAt: number
  timer: ReturnType<typeof setTimeout>
}

function inside({ currentTarget, clientX, clientY }: PointerEvent<HTMLButtonElement>) {
  const { left, right, top, bottom } = currentTarget.getBoundingClientRect()
  return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom
}

function useHold(duration: number, disabled: boolean, onConfirm: () => void) {
  const active = useRef<Hold | null>(null)
  const [phase, setPhase] = useState<"idle" | "holding" | "ready">("idle")

  const clear = useCallback(() => {
    const hold = active.current
    if (!hold) return
    active.current = null
    clearTimeout(hold.timer)
    if (hold.button.hasPointerCapture(hold.id)) hold.button.releasePointerCapture(hold.id)
  }, [])

  const cancel = useCallback(() => {
    clear()
    setPhase("idle")
  }, [clear])

  useEffect(() => {
    window.addEventListener("blur", cancel)
    return () => {
      window.removeEventListener("blur", cancel)
      clear()
    }
  }, [cancel, clear])

  useEffect(() => {
    cancel()
  }, [cancel, disabled, duration])

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (disabled || active.current || event.button !== 0 || !event.isPrimary) return
    const { currentTarget: button, pointerId: id } = event
    button.setPointerCapture(id)
    active.current = {
      id,
      button,
      readyAt: event.timeStamp + duration,
      timer: setTimeout(() => setPhase("ready"), duration),
    }
    setPhase("holding")
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const hold = active.current
    if (!hold || event.pointerId !== hold.id) return
    const confirmed = !disabled && inside(event) && event.timeStamp >= hold.readyAt
    cancel()
    if (confirmed) onConfirm()
  }

  function cancelPointer(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerId === active.current?.id) cancel()
  }

  return {
    phase,
    cancel,
    pointerHandlers: {
      onPointerDown: start,
      onPointerUp: release,
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        if (event.pointerId === active.current?.id && !inside(event)) cancel()
      },
      onPointerLeave: cancelPointer,
      onPointerCancel: cancelPointer,
      onLostPointerCapture: cancelPointer,
    },
  }
}

export const HoldToConfirm = forwardRef<HTMLButtonElement, HoldToConfirmProps>(function HoldToConfirm(
  {
    children,
    onConfirm,
    confirmTitle,
    confirmDescription,
    confirmLabel,
    cancelLabel,
    releaseLabel,
    instructions,
    duration = 800,
    disabled = false,
    size,
    className,
  },
  ref,
) {
  const milliseconds = duration >= 250 && duration <= 10_000 ? duration : 800
  const { locale } = useLimoLocale()
  const copy = holdMessages[locale]
  const { phase, cancel, pointerHandlers } = useHold(milliseconds, disabled, onConfirm)
  const [open, setOpen] = useState(false)
  const dialogPending = useRef(false)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const helpId = useId()

  useEffect(() => {
    if (disabled) {
      dialogPending.current = false
      setOpen(false)
    }
  }, [disabled])

  function close() {
    dialogPending.current = false
    setOpen(false)
  }

  return (
    <>
      <span id={helpId} className="limo-visually-hidden">
        {instructions ?? copy.instructions}
      </span>
      <Dialog
        open={!disabled && open}
        onOpenChange={(next) => {
          if (!next) close()
        }}
        title={confirmTitle}
        description={confirmDescription}
        initialFocus={cancelButton}
        footer={
          <>
            <Button ref={cancelButton} variant="secondary" onClick={close}>
              {cancelLabel ?? copy.cancel}
            </Button>
            <Button
              variant="danger"
              disabled={disabled}
              onClick={() => {
                if (disabled || !dialogPending.current) return
                close()
                onConfirm()
              }}
            >
              {confirmLabel ?? copy.confirm}
            </Button>
          </>
        }
        trigger={
          <Button
            {...pointerHandlers}
            ref={ref}
            variant="danger"
            size={size}
            disabled={disabled}
            className={clsx("limo-hold-confirm", className)}
            aria-describedby={helpId}
            aria-haspopup="dialog"
            data-hold={phase}
            style={{ "--limo-hold-time": `${milliseconds}ms` } as CSSProperties}
            onBlur={cancel}
            onKeyDown={(event) => {
              if (event.key === "Escape") cancel()
            }}
            onClick={(event) => {
              if (event.detail !== 0 || disabled) return
              cancel()
              dialogPending.current = true
              setOpen(true)
            }}
          >
            <span className="limo-hold-confirm-fill" aria-hidden="true" />
            <span className="limo-hold-confirm-label">{children}</span>
            <span className="limo-hold-confirm-release" aria-hidden="true">
              {releaseLabel ?? copy.release}
            </span>
          </Button>
        }
      >
        {null}
      </Dialog>
    </>
  )
})
