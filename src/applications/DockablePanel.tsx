"use client"

import { clsx } from "clsx"
import { GripHorizontal, PanelLeft, PanelRight, X } from "lucide-react"
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  dock: "Dock panel to side",
  float: "Float panel",
  close: "Close panel",
  dockUnavailable: "Docking needs more workspace width",
}
const messages = {
  en,
  "zh-CN": {
    dock: "将面板停靠至侧边",
    float: "浮动面板",
    close: "关闭面板",
    dockUnavailable: "工作区宽度不足，无法停靠",
  },
} satisfies Record<LimoLocale, typeof en>

export type DockablePanelMode = "floating" | "docked"

interface DockablePanelControls {
  open: boolean
  /** Pass the activation event to restore focus even if the browser leaves the button unfocused. */
  openPanel(event?: { readonly currentTarget: EventTarget | null }): void
}

interface DockablePanelLabels {
  dock?: string
  float?: string
  close?: string
  dockUnavailable?: string
}

export interface DockablePanelProps extends ComponentPropsWithoutRef<"div"> {
  /** Accessible name and visible heading of the secondary panel. */
  label: string
  primary: ReactNode | ((controls: DockablePanelControls) => ReactNode)
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  mode?: DockablePanelMode
  defaultMode?: DockablePanelMode
  onModeChange?: (mode: DockablePanelMode) => void
  /** Physical edge of the workspace. */
  side?: "left" | "right"
  /** Panel width in CSS pixels before fitting it to the workspace. */
  panelWidth?: number
  /** Minimum workspace width in CSS pixels for docking. */
  dockBreakpoint?: number
  draggable?: boolean
  closeOnEscape?: boolean
  labels?: DockablePanelLabels
}

type DragStart = {
  pointerId: number
  handle: HTMLDivElement
  startX: number
  startY: number
  bounds: DOMRect
  panel: DOMRect
}

type DragPosition = { x: number; y: number; preview: boolean }

const dockEdgeDistance = 48
const minimumDragDistance = 8

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function positiveLength(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? value : fallback
}

function getDragPosition(
  drag: DragStart,
  bounds: DOMRect,
  clientX: number,
  clientY: number,
  side: "left" | "right",
): DragPosition {
  const dx = clientX - drag.startX
  const edgeDistance = side === "right" ? bounds.right - clientX : clientX - bounds.left
  const towardEdge = side === "right" ? dx : -dx
  const inLandingColumn = clientY >= bounds.top && clientY <= bounds.bottom
  return {
    x: clamp(dx, drag.bounds.left - drag.panel.left, drag.bounds.right - drag.panel.right),
    y: clamp(
      clientY - drag.startY,
      drag.bounds.top - drag.panel.top,
      drag.bounds.bottom - drag.panel.bottom,
    ),
    preview: inLandingColumn && towardEdge >= minimumDragDistance && edgeDistance <= dockEdgeDistance,
  }
}

export function DockablePanel({
  label,
  primary,
  children,
  open,
  defaultOpen = true,
  onOpenChange,
  mode,
  defaultMode = "floating",
  onModeChange,
  side = "right",
  panelWidth = 296,
  dockBreakpoint = 592,
  draggable = true,
  closeOnEscape = false,
  labels,
  className,
  style,
  ...props
}: DockablePanelProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const root = useRef<HTMLDivElement>(null)
  const primaryContent = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const panelOwnedFocus = useRef(false)
  const activeDrag = useRef<DragStart | null>(null)
  const [width, setWidth] = useState(0)
  const [localOpen, setLocalOpen] = useState(defaultOpen)
  const [localMode, setLocalMode] = useState(defaultMode)
  const [drag, setDrag] = useState<DragPosition | null>(null)

  const isOpen = open ?? localOpen
  const wasOpen = useRef(isOpen)
  const preferredMode = mode ?? localMode
  const panelSize = positiveLength(panelWidth, 296)
  const canDock = width >= Math.max(positiveLength(dockBreakpoint, 592), panelSize + 200)
  const presentation = canDock ? preferredMode : "floating"
  const docked = presentation === "docked"
  const canDrag = isOpen && canDock && !docked && draggable
  const dragPreview = canDrag && Boolean(drag?.preview)

  useEffect(() => {
    const workspace = root.current
    const view = workspace?.ownerDocument.defaultView
    if (!workspace || !view) return
    function measure() {
      if (workspace) setWidth(workspace.getBoundingClientRect().width)
    }
    measure()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    observer?.observe(workspace)
    view.addEventListener("resize", measure)
    return () => {
      observer?.disconnect()
      view.removeEventListener("resize", measure)
    }
  }, [])

  useEffect(() => {
    const changed = isOpen !== wasOpen.current
    wasOpen.current = isOpen
    const surface = panel.current
    if (!changed || !surface) return

    const doc = surface.ownerDocument
    const focused = doc.activeElement
    if (isOpen) {
      if (docked) return
      const opener = returnFocus.current
      if (focused === doc.body && opener && (!canDock || !opener.isConnected)) {
        closeButton.current?.focus()
      } else if (focused instanceof HTMLElement && primaryContent.current?.contains(focused)) {
        const { left, top, width, height } = focused.getBoundingClientRect()
        const aboveFocus = doc.elementFromPoint?.(left + width / 2, top + height / 2)
        const openingCompactSheet = !canDock && returnFocus.current === focused
        if (openingCompactSheet || (aboveFocus && surface.contains(aboveFocus))) {
          returnFocus.current = focused
          closeButton.current?.focus()
        }
      }
      return
    }

    const focusInside = surface.contains(focused)
    if (focused === doc.body || focusInside) {
      const opener = returnFocus.current
      if (opener?.isConnected) opener.focus()
      else if (opener || focusInside || panelOwnedFocus.current) primaryContent.current?.focus()
    }
    panelOwnedFocus.current = false
    returnFocus.current = null
  }, [canDock, docked, isOpen])

  function requestOpen(next: boolean, trigger?: EventTarget | null) {
    if (isOpen === next) return
    const opener = trigger instanceof HTMLElement ? trigger : panel.current?.ownerDocument.activeElement
    if (next && opener instanceof HTMLElement && opener !== opener.ownerDocument.body) {
      returnFocus.current = opener
    }
    if (open === undefined) setLocalOpen(next)
    onOpenChange?.(next)
  }

  function requestMode(next: DockablePanelMode) {
    if (!canDock || next === preferredMode) return
    if (mode === undefined) setLocalMode(next)
    onModeChange?.(next)
  }

  const cancelDrag = useCallback(() => {
    const current = activeDrag.current
    if (!current) return
    activeDrag.current = null
    setDrag(null)
    if (current.handle.hasPointerCapture(current.pointerId)) {
      current.handle.releasePointerCapture(current.pointerId)
    }
  }, [])

  useEffect(() => {
    if (!canDrag) {
      cancelDrag()
      return
    }
    const doc = root.current?.ownerDocument
    function escape(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.key !== "Escape" || !activeDrag.current)
        return
      event.preventDefault()
      event.stopPropagation()
      cancelDrag()
    }
    doc?.addEventListener("keydown", escape, true)
    return () => {
      doc?.removeEventListener("keydown", escape, true)
      cancelDrag()
    }
  }, [canDrag, cancelDrag, side, width])

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!canDrag || event.button !== 0 || !event.isPrimary || event.pointerType === "touch") return
    if (!root.current || !panel.current || activeDrag.current) return

    const handle = event.currentTarget
    handle.setPointerCapture(event.pointerId)
    activeDrag.current = {
      pointerId: event.pointerId,
      handle,
      startX: event.clientX,
      startY: event.clientY,
      bounds: root.current.getBoundingClientRect(),
      panel: panel.current.getBoundingClientRect(),
    }
    setDrag({ x: 0, y: 0, preview: false })
    event.preventDefault()
  }

  function dragPosition(event: PointerEvent<HTMLDivElement>, start: DragStart) {
    const bounds = root.current?.getBoundingClientRect()
    if (!bounds || Math.abs(bounds.width - start.bounds.width) >= 0.5) return undefined
    return getDragPosition(start, bounds, event.clientX, event.clientY, side)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = activeDrag.current
    if (current?.pointerId !== event.pointerId) return
    const position = dragPosition(event, current)
    if (position) setDrag(position)
    else cancelDrag()
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, canceled: boolean) {
    const current = activeDrag.current
    if (current?.pointerId !== event.pointerId) return
    const shouldDock = !canceled && dragPosition(event, current)?.preview
    cancelDrag()
    if (shouldDock) requestMode("docked")
  }

  function closeWithEscape(event: KeyboardEvent<HTMLElement>) {
    if (
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.key !== "Escape" ||
      docked ||
      !closeOnEscape
    )
      return
    event.preventDefault()
    event.stopPropagation()
    requestOpen(false)
  }

  const dockLabel = labels?.dock ?? copy.dock
  const floatLabel = labels?.float ?? copy.float
  const closeLabel = labels?.close ?? copy.close
  const DockIcon = side === "right" ? PanelRight : PanelLeft
  const toggleLabel = docked ? floatLabel : dockLabel
  const panelStyle = {
    "--limo-dock-panel-width": `${panelSize}px`,
    "--limo-dock-drag-x": `${canDrag ? (drag?.x ?? 0) : 0}px`,
    "--limo-dock-drag-y": `${canDrag ? (drag?.y ?? 0) : 0}px`,
    ...style,
  } as CSSProperties

  return (
    <div
      {...props}
      className={clsx("limo-dockable", className)}
      ref={root}
      style={panelStyle}
      data-side={side}
      data-mode={presentation}
      data-compact={!canDock || undefined}
      data-reserved={isOpen && (docked || dragPreview) ? "" : undefined}
      data-dragging={canDrag && drag ? "" : undefined}
      data-preview={dragPreview ? "" : undefined}
    >
      <div className="limo-dockable-primary" ref={primaryContent} tabIndex={-1}>
        {typeof primary === "function"
          ? primary({ open: isOpen, openPanel: (event) => requestOpen(true, event?.currentTarget) })
          : primary}
      </div>
      <div className="limo-dockable-preview" aria-hidden="true" />
      <aside
        aria-label={label}
        className="limo-dockable-panel"
        data-mode={presentation}
        hidden={!isOpen}
        onFocusCapture={() => {
          panelOwnedFocus.current = true
        }}
        onBlurCapture={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
            panelOwnedFocus.current = false
          }
        }}
        onKeyDown={closeWithEscape}
        ref={panel}
      >
        <div className="limo-dockable-header">
          <div
            className="limo-dockable-handle"
            data-draggable={canDrag ? "" : undefined}
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={(event) => endDrag(event, false)}
            onPointerCancel={(event) => endDrag(event, true)}
            onLostPointerCapture={(event) => endDrag(event, true)}
          >
            {canDrag && <GripHorizontal size={16} aria-hidden="true" className="limo-dockable-grip" />}
            <span>{label}</span>
          </div>
          <Button
            type="button"
            size="sm"
            iconOnly
            variant="ghost"
            aria-label={toggleLabel}
            aria-disabled={!canDock || undefined}
            title={canDock ? toggleLabel : (labels?.dockUnavailable ?? copy.dockUnavailable)}
            onClick={() => requestMode(docked ? "floating" : "docked")}
          >
            <DockIcon size={16} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="sm"
            iconOnly
            variant="ghost"
            aria-label={closeLabel}
            title={closeLabel}
            ref={closeButton}
            onClick={() => requestOpen(false)}
          >
            <X size={16} aria-hidden="true" />
          </Button>
        </div>
        <div className="limo-dockable-body">{isOpen ? children : null}</div>
      </aside>
    </div>
  )
}
