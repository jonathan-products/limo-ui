"use client"

import { clsx } from "clsx"
import { Check } from "lucide-react"
import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react"
import { useLimoLocale } from "../locale.js"
import { ActionLabel } from "./shared.js"
import { Drawer, type DialogProps } from "./surfaces.js"
import type { DropdownMenuProps, OverlayPresentation } from "./anchored.js"

const query = "(pointer: coarse)"
function subscribe(onChange: () => void) {
  const pointer = window.matchMedia?.(query)
  pointer?.addEventListener("change", onChange)
  return () => pointer?.removeEventListener("change", onChange)
}
const desktop = () => false
const coarse = () => window.matchMedia?.(query).matches ?? false
const noop = () => () => {}

export function useSheetPresentation(presentation: OverlayPresentation = "popover") {
  const responsive = presentation === "responsive"
  const touch = useSyncExternalStore(responsive ? subscribe : noop, responsive ? coarse : desktop, desktop)
  return presentation === "sheet" || touch
}

function SheetBody({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const sheet = ref.current?.closest<HTMLElement>(".limo-touch-sheet")
    const viewport = window.visualViewport
    if (!sheet || !viewport) return
    function update() {
      if (!viewport || !sheet) return
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
      sheet.style.setProperty("--limo-sheet-bottom", inset + "px")
      sheet.style.setProperty("--limo-sheet-height", viewport.height + "px")
    }
    update()
    viewport.addEventListener("resize", update)
    viewport.addEventListener("scroll", update)
    window.addEventListener("resize", update)
    return () => {
      viewport.removeEventListener("resize", update)
      viewport.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])
  return (
    <div ref={ref} className="limo-touch-body">
      {children}
    </div>
  )
}

export const TouchSheet = forwardRef<HTMLDivElement, DialogProps>(function TouchSheet(props, ref) {
  return (
    <Drawer {...props} side="bottom" ref={ref} className={clsx("limo-touch-sheet", props.className)}>
      <SheetBody>{props.children}</SheetBody>
    </Drawer>
  )
})

function navigate(event: KeyboardEvent<HTMLDivElement>) {
  const { key, currentTarget, target } = event
  if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(key)) return
  const enabled = Array.from(currentTarget.querySelectorAll<HTMLButtonElement>("button:enabled"))
  const index = enabled.findIndex((el) => el === target)
  if (index === -1) return
  event.preventDefault()
  const delta = key === "ArrowDown" ? 1 : -1
  const next =
    key === "Home"
      ? 0
      : key === "End"
        ? enabled.length - 1
        : (index + delta + enabled.length) % enabled.length
  enabled[next]?.focus()
}

export const ActionSheet = forwardRef<HTMLDivElement, DropdownMenuProps>(function ActionSheet(props, ref) {
  const { items, selectedId, onSelect } = props
  const { locale } = useLimoLocale()
  const [local, setLocal] = useState(props.defaultOpen ?? false)
  const initialFocus = useRef<HTMLButtonElement>(null)
  const first =
    items.find((item) => !item.disabled && item.id === selectedId) ?? items.find((item) => !item.disabled)
  function change(next: boolean) {
    if (props.open === undefined) setLocal(next)
    props.onOpenChange?.(next)
  }
  return (
    <TouchSheet
      ref={ref}
      open={props.open ?? local}
      onOpenChange={change}
      style={props.style}
      className={props.className}
      trigger={props.trigger}
      title={props.sheetTitle ?? (locale === "zh-CN" ? "操作" : "Actions")}
      initialFocus={first ? initialFocus : undefined}
    >
      <div className="limo-sheet-actions" onKeyDown={navigate}>
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            ref={first === item ? initialFocus : undefined}
            className="limo-action-item"
            disabled={item.disabled}
            data-disabled={item.disabled || undefined}
            data-danger={item.danger || undefined}
            aria-pressed={selectedId === undefined ? undefined : selectedId === item.id}
            onClick={() => {
              item.onSelect?.()
              onSelect?.(item.id)
              change(false)
            }}
          >
            <ActionLabel item={item} />
            {item.id === selectedId && <Check aria-hidden className="limo-order-check" />}
          </button>
        ))}
      </div>
    </TouchSheet>
  )
})
