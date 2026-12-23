"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"

const labels = { en: "Selection actions", "zh-CN": "选中文本操作" } satisfies Record<LimoLocale, string>

export interface TextSelectionAction {
  id: string
  label: string
  onSelect: (text: string) => void
}

export interface TextSelectionActionsProps {
  actions: readonly TextSelectionAction[]
  children: ReactNode
  label?: string
}

interface SelectedText {
  text: string
  rect: DOMRect
}

export function TextSelectionActions({ actions, children, label }: TextSelectionActionsProps) {
  const { locale } = useLimoLocale()
  const scope = useRef<HTMLDivElement>(null)
  const toolbar = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<SelectedText | null>(null)
  const [size, setSize] = useState({ width: 180, height: 36 })

  useEffect(() => {
    const doc = scope.current?.ownerDocument
    const view = doc?.defaultView
    if (!doc || !view) return
    function update() {
      const selection = view?.getSelection()
      if (
        !scope.current ||
        !selection?.rangeCount ||
        selection.isCollapsed ||
        !scope.current.contains(selection.anchorNode) ||
        !scope.current.contains(selection.focusNode)
      ) {
        setSelected(null)
        return
      }
      const text = selection.toString().trim()
      const rect = selection.getRangeAt(0).getBoundingClientRect()
      setSelected(text && (rect.width || rect.height) ? { text, rect } : null)
    }

    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !toolbar.current) return
      event.preventDefault()
      if (toolbar.current.contains(doc?.activeElement ?? null)) scope.current?.focus()
      view?.getSelection()?.removeAllRanges()
      setSelected(null)
    }

    doc.addEventListener("selectionchange", update)
    doc.addEventListener("keydown", escape)
    view.addEventListener("scroll", update, true)
    view.addEventListener("resize", update)
    return () => {
      doc.removeEventListener("selectionchange", update)
      doc.removeEventListener("keydown", escape)
      view.removeEventListener("scroll", update, true)
      view.removeEventListener("resize", update)
    }
  }, [])

  const visible = Boolean(selected && actions.length)
  useEffect(() => {
    const element = toolbar.current
    if (!visible || !element) return
    const measure = () => setSize({ width: element.offsetWidth, height: element.offsetHeight })
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    measure()
    return () => observer.disconnect()
  }, [visible])

  function run(action: TextSelectionAction) {
    if (!selected) return
    toolbar.current?.ownerDocument.defaultView?.getSelection()?.removeAllRanges()
    if (toolbar.current?.contains(toolbar.current.ownerDocument.activeElement)) scope.current?.focus()
    setSelected(null)
    action.onSelect(selected.text)
  }

  const view = scope.current?.ownerDocument.defaultView
  const x = selected ? selected.rect.left + selected.rect.width / 2 : 0
  const left = Math.max(8, Math.min(x - size.width / 2, (view?.innerWidth ?? 0) - size.width - 8))
  const above = selected ? selected.rect.top - size.height - 8 : 0
  const below = selected ? selected.rect.bottom + 8 : 0
  const top = above >= 8 ? above : Math.max(8, Math.min(below, (view?.innerHeight ?? 0) - size.height - 8))

  return (
    <>
      <div ref={scope} className="limo-selection-scope" tabIndex={0}>
        {children}
      </div>
      {visible && (
        <div
          ref={toolbar}
          className="limo-selection-actions"
          role="group"
          aria-label={label === undefined ? labels[locale] : label}
          style={{ left, top }}
        >
          {actions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="ghost"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(action)}
            >
              {action.label}
            </Button>
          ))}
        </div>
      )}
    </>
  )
}
