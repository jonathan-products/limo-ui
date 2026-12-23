"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { clsx } from "clsx"
import { ArrowRight } from "lucide-react"
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react"
import { Button } from "../controls/actions.js"
import { Dialog } from "../overlays/surfaces.js"

const slideMessages = {
  en: {
    confirm: "Confirm",
    cancel: "Cancel",
    instructions:
      "Drag the handle to the other end and release. Tap or press Enter or Space for a confirmation dialog.",
  },
  "zh-CN": {
    confirm: "确认",
    cancel: "取消",
    instructions: "将滑块拖到另一端后松开。点击或按 Enter 或空格键打开确认对话框。",
  },
} satisfies Record<LimoLocale, { confirm: string; cancel: string; instructions: string }>

export interface SlideToConfirmProps {
  children: ReactNode
  onConfirm: () => void
  confirmTitle: ReactNode
  confirmDescription?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  disabled?: boolean
  className?: string
  instructions?: string
}

type Gesture = {
  id: number
  handle: HTMLButtonElement
  x: number
  y: number
  travel: number
  direction: number
}

function displacement(gesture: Gesture, event: PointerEvent<HTMLButtonElement>) {
  return (event.clientX - gesture.x) * gesture.direction
}

function withinTrack(track: HTMLDivElement, event: PointerEvent<HTMLButtonElement>) {
  const bounds = track.getBoundingClientRect()
  return (
    event.clientY >= bounds.top &&
    event.clientY <= bounds.bottom &&
    event.clientX >= bounds.left &&
    event.clientX <= bounds.right
  )
}

export function SlideToConfirm({
  children,
  onConfirm,
  confirmTitle,
  confirmDescription,
  confirmLabel,
  cancelLabel,
  disabled = false,
  className,
  instructions,
}: SlideToConfirmProps) {
  const track = useRef<HTMLDivElement>(null)
  const { locale } = useLimoLocale()
  const copy = slideMessages[locale]
  const cancelButton = useRef<HTMLButtonElement>(null)
  const active = useRef<Gesture | null>(null)
  const dialogPending = useRef(false)
  const suppressClick = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState(0)
  const [open, setOpen] = useState(false)
  const helpId = useId()

  const clear = useCallback(() => {
    const gesture = active.current
    if (!gesture) return
    active.current = null
    if (gesture.handle.hasPointerCapture(gesture.id)) gesture.handle.releasePointerCapture(gesture.id)
  }, [])

  const reset = useCallback(() => {
    clear()
    setDragging(false)
    setProgress(0)
  }, [clear])

  const abort = useCallback(() => {
    if (active.current) suppressClick.current = true
    reset()
  }, [reset])

  function close() {
    dialogPending.current = false
    setOpen(false)
  }

  useEffect(() => {
    window.addEventListener("blur", abort)
    return () => {
      window.removeEventListener("blur", abort)
      clear()
    }
  }, [abort, clear])

  useEffect(() => {
    if (disabled) {
      abort()
      close()
    }
  }, [disabled, abort])

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0 || disabled || active.current || open || !track.current)
      return
    suppressClick.current = false
    const handle = event.currentTarget
    const travel = track.current.getBoundingClientRect().width - handle.getBoundingClientRect().width
    if (travel <= 0) return
    const direction = getComputedStyle(track.current).direction === "rtl" ? -1 : 1
    active.current = { id: event.pointerId, handle, x: event.clientX, y: event.clientY, travel, direction }
    handle.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const gesture = active.current
    if (!gesture || gesture.id !== event.pointerId || !track.current) return
    if (!withinTrack(track.current, event)) {
      abort()
      return
    }
    const delta = displacement(gesture, event)
    if (Math.abs(delta) > 4 || Math.abs(event.clientY - gesture.y) > 4) suppressClick.current = true
    setProgress(Math.max(0, Math.min(1, delta / gesture.travel)))
  }

  function release(event: PointerEvent<HTMLButtonElement>) {
    const gesture = active.current
    if (!gesture || gesture.id !== event.pointerId || !track.current) return
    const delta = displacement(gesture, event)
    const inside = withinTrack(track.current, event)
    const confirm = !disabled && inside && delta >= Math.max(5, gesture.travel * 0.9)
    if (!inside || Math.abs(delta) > 4 || Math.abs(event.clientY - gesture.y) > 4)
      suppressClick.current = true
    reset()
    if (confirm) onConfirm()
  }

  function cancelPointer(event: PointerEvent<HTMLButtonElement>) {
    if (active.current?.id === event.pointerId) abort()
  }

  return (
    <div
      ref={track}
      className={clsx("limo-slide-confirm", className)}
      data-dragging={dragging ? "" : undefined}
      style={{ "--limo-slide-progress": progress } as CSSProperties}
    >
      <span className="limo-slide-confirm-label" aria-hidden="true">
        {children}
      </span>
      <span className="limo-visually-hidden" id={helpId}>
        {instructions ?? copy.instructions}
      </span>
      <Dialog
        title={confirmTitle}
        children={null}
        description={confirmDescription}
        open={!disabled && open}
        onOpenChange={(next) => {
          if (!next) close()
        }}
        initialFocus={cancelButton}
        footer={
          <>
            <Button ref={cancelButton} variant="secondary" onClick={close}>
              {cancelLabel ?? copy.cancel}
            </Button>
            <Button
              variant="danger"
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
            className="limo-slide-confirm-handle"
            iconOnly
            size="lg"
            variant="primary"
            disabled={disabled}
            aria-describedby={helpId}
            aria-haspopup="dialog"
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={cancelPointer}
            onLostPointerCapture={cancelPointer}
            onBlur={abort}
            onKeyDown={(event) => {
              if (event.key === "Escape") abort()
            }}
            onClick={(event) => {
              if (disabled || (event.detail !== 0 && suppressClick.current)) return
              abort()
              dialogPending.current = true
              setOpen(true)
            }}
          >
            <ArrowRight aria-hidden size={18} />
            <span className="limo-visually-hidden">{children}</span>
          </Button>
        }
      />
    </div>
  )
}
