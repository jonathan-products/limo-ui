"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  editing: "Code editing",
  indent: "Indent selection",
  unindent: "Unindent selection",
}
const messages = {
  en,
  "zh-CN": {
    editing: "代码编辑",
    indent: "缩进选中内容",
    unindent: "取消选中内容缩进",
  },
} satisfies Record<LimoLocale, typeof en>

export interface CodeEditorProps {
  label: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  tabSize?: number
  readOnly?: boolean
  name?: string
}

export function CodeEditor({
  label,
  value,
  defaultValue = "",
  onValueChange,
  tabSize = 2,
  readOnly,
  name,
}: CodeEditorProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [local, setLocal] = useState(defaultValue)
  const [scroll, setScroll] = useState(0)
  const input = useRef<HTMLTextAreaElement>(null)
  const pending = useRef<{ code: string; start: number; end: number } | null>(null)
  const id = useId()
  const code = value ?? local
  const indentSize = Math.max(1, Math.min(8, Number.isFinite(tabSize) ? Math.floor(tabSize) : 2))

  useEffect(() => {
    const range = pending.current
    if (!range || range.code !== code) return
    pending.current = null
    input.current?.setSelectionRange(range.start, range.end)
  }, [code])

  function update(next: string) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }

  function indent(adding: boolean) {
    const editor = input.current
    if (!editor || readOnly) return
    const start = editor.selectionStart
    const end = editor.selectionEnd
    const first = start ? code.lastIndexOf("\n", start - 1) + 1 : 0
    const last = start !== end && code[end - 1] === "\n" ? end - 1 : end
    const lineEnding = code.indexOf("\n", last)
    const boundary = lineEnding < 0 ? code.length : lineEnding
    const old = code.slice(first, boundary)
    const width = new RegExp("^ {1," + indentSize + "}")
    const next = old
      .split("\n")
      .map((line) => {
        if (adding) return " ".repeat(indentSize) + line
        return line.startsWith("\t") ? line.slice(1) : line.replace(width, "")
      })
      .join("\n")
    const changed = code.slice(0, first) + next + code.slice(boundary)
    editor.focus()
    if (changed === code) return
    const offset = Math.max(first, start + next.length - old.length)
    pending.current =
      start === end
        ? { code: changed, start: offset, end: offset }
        : { code: changed, start: first, end: first + next.length }
    update(changed)
  }

  return (
    <div className="limo-editor-stack">
      <label htmlFor={id}>{label}</label>
      {!readOnly && (
        <div className="limo-editor-actions" role="group" aria-label={copy.editing}>
          <Button
            size="sm"
            variant="secondary"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => indent(true)}
          >
            {copy.indent}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => indent(false)}
          >
            {copy.unindent}
          </Button>
        </div>
      )}
      <div className="limo-code-editor">
        <div aria-hidden="true" className="limo-code-lines">
          <div style={{ transform: "translateY(" + -scroll + "px)" }}>
            {code.split("\n").map((_, index) => (
              <div key={index}>{index + 1}</div>
            ))}
          </div>
        </div>
        <textarea
          id={id}
          name={name}
          ref={input}
          rows={7}
          value={code}
          readOnly={readOnly}
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="off"
          wrap="off"
          style={{ tabSize: indentSize }}
          onScroll={(event) => setScroll(event.currentTarget.scrollTop)}
          onChange={(event) => update(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (!event.altKey || (event.key !== "]" && event.key !== "[")) return
            event.preventDefault()
            indent(event.key === "]")
          }}
        />
      </div>
    </div>
  )
}
