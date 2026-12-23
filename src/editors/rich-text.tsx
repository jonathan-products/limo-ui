"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useEffect, useRef, useState } from "react"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  formatting: "Text formatting",
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
}
const messages = {
  en,
  "zh-CN": {
    formatting: "文本格式",
    bold: "加粗",
    italic: "斜体",
    underline: "下划线",
  },
} satisfies Record<LimoLocale, typeof en>

const markElements = { bold: "strong", italic: "em", underline: "u" } as const
export type RichTextMark = keyof typeof markElements

export interface RichTextRun {
  text: string
  marks?: readonly RichTextMark[]
}

const empty: readonly RichTextRun[] = []
const marks: readonly RichTextMark[] = ["bold", "italic", "underline"]
const blocks = new Set(["DIV", "P", "LI", "BLOCKQUOTE"])

function marksFor(element: HTMLElement, inherited: readonly RichTextMark[]) {
  const tag = element.tagName.toLowerCase()
  return marks.filter((mark) => {
    if (element.dataset.limoUnmark === mark) return false
    return (
      inherited.includes(mark) ||
      tag === markElements[mark] ||
      (mark === "bold" && tag === "b") ||
      (mark === "italic" && tag === "i")
    )
  })
}

function readRuns(root: HTMLElement) {
  const runs: RichTextRun[] = []
  function append(text: string, active: readonly RichTextMark[]) {
    if (text) runs.push(active.length ? { text, marks: active } : { text })
  }

  function read(node: Node, inherited: readonly RichTextMark[]) {
    if (node.nodeType === 3) {
      append(node.textContent ?? "", inherited)
      return
    }
    if (node.nodeType !== 1) return
    const element = node as HTMLElement
    if (blocks.has(element.tagName) && runs.length && !runs.at(-1)?.text.endsWith("\n")) append("\n", [])
    if (element.tagName === "BR") {
      if (element.parentNode !== root || root.childNodes.length > 1) append("\n", inherited)
      return
    }
    const active = marksFor(element, inherited)
    element.childNodes.forEach((child) => read(child, active))
  }
  root.childNodes.forEach((child) => read(child, []))
  return runs
}

function writeRuns(root: HTMLElement, runs: readonly RichTextRun[]) {
  const fragment = root.ownerDocument.createDocumentFragment()
  for (const run of runs) {
    let node: Node = root.ownerDocument.createTextNode(run.text)
    for (const mark of run.marks ?? []) {
      if (!Object.hasOwn(markElements, mark)) continue
      const wrapper = root.ownerDocument.createElement(markElements[mark])
      wrapper.append(node)
      node = wrapper
    }
    fragment.append(node)
  }
  root.replaceChildren(fragment)
}

function currentRange(root: HTMLElement) {
  const selection = root.ownerDocument.getSelection()
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null
  return range && root.contains(range.startContainer) && root.contains(range.endContainer) ? range : null
}

function afterInsertion(root: HTMLElement, range: Range) {
  const selection = root.ownerDocument.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(range)
}

export interface RichTextEditorProps {
  label: string
  value?: readonly RichTextRun[]
  defaultValue?: readonly RichTextRun[]
  onValueChange?: (value: readonly RichTextRun[]) => void
  readOnly?: boolean
}

export function RichTextEditor({
  label,
  value,
  defaultValue = empty,
  onValueChange,
  readOnly,
}: RichTextEditorProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [local, setLocal] = useState(defaultValue)
  const [selection, setSelection] = useState(false)
  const [revision, setRevision] = useState(0)
  const surface = useRef<HTMLDivElement>(null)
  const selected = useRef<Range | null>(null)
  const display = value ?? local

  useEffect(() => {
    const root = surface.current
    if (root && JSON.stringify(readRuns(root)) !== JSON.stringify(display)) writeRuns(root, display)
  }, [display, revision])

  useEffect(() => {
    const root = surface.current
    if (!root) return
    const update = () => {
      const range = currentRange(root)
      if (!range && root.ownerDocument.activeElement !== root) return
      selected.current = range && !range.collapsed ? range.cloneRange() : null
      setSelection(Boolean(selected.current))
    }
    root.ownerDocument.addEventListener("selectionchange", update)
    return () => root.ownerDocument.removeEventListener("selectionchange", update)
  }, [])

  function emit(root: HTMLDivElement) {
    const next = readRuns(root)
    if (value === undefined) setLocal(next)
    else setRevision((previous) => previous + 1)
    onValueChange?.(next)
  }

  function format(mark: RichTextMark) {
    const root = surface.current
    const range = root ? (currentRange(root) ?? selected.current) : null
    if (!root || !range || range.collapsed || !root.contains(range.commonAncestorContainer)) return
    const start = range.startContainer.parentElement
    const end = range.endContainer.parentElement
    const clear = start?.closest(markElements[mark])?.contains(end ?? null) ?? false
    const wrapper = root.ownerDocument.createElement(clear ? "span" : markElements[mark])
    if (clear) {
      wrapper.dataset.limoUnmark = mark
      if (mark === "bold") wrapper.style.fontWeight = "normal"
      if (mark === "italic") wrapper.style.fontStyle = "normal"
      if (mark === "underline") wrapper.style.display = "inline-block"
    }
    wrapper.append(range.extractContents())
    range.insertNode(wrapper)
    range.selectNodeContents(wrapper)
    root.focus()
    afterInsertion(root, range)
    emit(root)
  }

  const editor = (
    <div className="limo-editor-stack">
      {!readOnly && (
        <div className="limo-editor-actions" role="group" aria-label={copy.formatting}>
          {marks.map((mark) => (
            <Button
              key={mark}
              size="sm"
              variant="secondary"
              disabled={!selection}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => format(mark)}
            >
              {copy[mark]}
            </Button>
          ))}
        </div>
      )}
      <div
        ref={surface}
        className="limo-edit-surface"
        role="textbox"
        aria-label={label}
        aria-multiline="true"
        aria-readonly={readOnly || undefined}
        contentEditable={!readOnly}
        suppressContentEditableWarning
        tabIndex={0}
        onInput={(event) => emit(event.currentTarget)}
        onDrop={(event) => event.preventDefault()}
        onPaste={(event) => {
          event.preventDefault()
          if (readOnly) return
          const root = event.currentTarget
          const range = currentRange(root)
          if (!range) return
          const text = root.ownerDocument.createTextNode(event.clipboardData.getData("text/plain"))
          range.deleteContents()
          range.insertNode(text)
          range.setStartAfter(text)
          range.collapse(true)
          afterInsertion(root, range)
          emit(root)
        }}
      />
    </div>
  )
  return <AdaptiveHeight>{editor}</AdaptiveHeight>
}
