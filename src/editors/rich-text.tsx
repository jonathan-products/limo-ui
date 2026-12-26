"use client"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useEffect, useRef, useState, useId } from "react"
import { Button } from "../controls/actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

import { Bold, Italic, Underline, Link2, Unlink, Check, X } from "lucide-react"
import { Input } from "../controls/fields.js"
import {
  afterInsertion,
  currentRange,
  describeRange,
  marks,
  readRuns,
  restoreRange,
  safeAddress,
  sameDocument,
  transformRuns,
  writeRuns,
  type RichTextMark,
  type RichTextRun,
  type TextSpan,
} from "./rich-runs.js"

export type { RichTextMark, RichTextRun } from "./rich-runs.js"
const empty: readonly RichTextRun[] = []
const icons = { bold: Bold, italic: Italic, underline: Underline }

const en = {
  link: "Link",
  address: "Link address",
  remove: "Remove link",
  apply: "Apply link",
  cancel: "Cancel",
  invalid: "Enter an http:// or https:// address without sign-in details.",
  formatting: "Text formatting",
  bold: "Bold",
  italic: "Italic",
  underline: "Underline",
}
const messages = {
  en,
  "zh-CN": {
    formatting: "文本格式",
    link: "链接",
    address: "链接地址",
    remove: "移除链接",
    apply: "应用链接",
    cancel: "取消",
    invalid: "请输入不含账号密码的 http:// 或 https:// 地址。",
    bold: "加粗",
    italic: "斜体",
    underline: "下划线",
  },
} satisfies Record<LimoLocale, typeof en>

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
  const [link, setLink] = useState<
    (TextSpan & { original: Range; address: string; invalid?: boolean }) | null
  >(null)
  const [linked, setLinked] = useState(false)
  const errorId = useId()
  const address = useRef<HTMLInputElement>(null)
  const pending = useRef<TextSpan | null>(null)
  const editing = !readOnly && link !== null

  useEffect(() => {
    if (editing) {
      address.current?.focus()
      address.current?.select()
    }
  }, [editing])

  useEffect(() => {
    const root = surface.current
    if (!root) return
    if (readOnly) setLink(null)
    const replace = !sameDocument(readRuns(root), display)
    if (replace || pending.current) {
      writeRuns(root, display)
      setLink(null)
      selected.current = null
      setSelection(false)
      setLinked(false)
    }
    if (pending.current && !readOnly) restoreRange(root, pending.current)
    pending.current = null
  }, [display, revision, readOnly])

  useEffect(() => {
    const root = surface.current
    if (!root) return
    const update = () => {
      const range = currentRange(root)
      if (!range && root.ownerDocument.activeElement !== root) return
      selected.current = range?.cloneRange() ?? null
      setLinked(Boolean(range?.startContainer.parentElement?.closest("a")))
      setSelection(Boolean(range && !range.collapsed))
    }
    root.ownerDocument.addEventListener("selectionchange", update)
    return () => root.ownerDocument.removeEventListener("selectionchange", update)
  }, [])

  function emit(root: HTMLDivElement) {
    setLink(null)
    const next = readRuns(root)
    if (value === undefined) setLocal(next)
    else setRevision((previous) => previous + 1)
    onValueChange?.(next)
  }

  function span(anchor?: Element | null) {
    const root = surface.current
    if (!root) return
    const range = currentRange(root) ?? selected.current
    const target = anchor ?? (range?.collapsed && range.startContainer.parentElement?.closest("a"))
    if (target && root.contains(target)) {
      const entire = root.ownerDocument.createRange()
      entire.selectNodeContents(target)
      return { ...describeRange(root, entire), original: entire }
    }
    if (range && !range.collapsed && root.contains(range.commonAncestorContainer))
      return { ...describeRange(root, range), original: range.cloneRange() }
  }

  function change(selection: TextSpan, action: { mark: RichTextMark } | { href?: string }) {
    const root = surface.current
    if (!root) return
    const next = transformRuns(readRuns(root), selection, action)
    pending.current = selection
    setLink(null)
    if (value === undefined) setLocal(next)
    else setRevision((previous) => previous + 1)
    onValueChange?.(next)
  }

  function beginLink(anchor?: Element | null) {
    const selectedSpan = span(anchor)
    if (!selectedSpan) return
    setLink({ ...selectedSpan, address: selectedSpan.href ?? "" })
  }

  function cancel() {
    const root = surface.current
    if (root && link && root.contains(link.original.commonAncestorContainer)) {
      root.focus({ preventScroll: true })
      afterInsertion(root, link.original)
    }
    setLink(null)
  }

  function apply() {
    if (!link) return
    const href = safeAddress(link.address)
    if (href) change(link, { href })
    else {
      setLink({ ...link, invalid: true })
      address.current?.focus()
    }
  }

  const editor = (
    <div className="limo-editor-stack">
      {!readOnly && (
        <div className="limo-editor-actions" role="group" aria-label={copy.formatting}>
          {marks.map((mark) => {
            const Icon = icons[mark]
            return (
              <Button
                key={mark}
                size="sm"
                variant="secondary"
                aria-label={copy[mark]}
                title={copy[mark]}
                disabled={editing || !selection}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  const text = span()
                  if (text) change(text, { mark })
                }}
              >
                <Icon size={16} aria-hidden />
              </Button>
            )
          })}
          <Button
            size="sm"
            variant="secondary"
            disabled={editing || (!selection && !linked)}
            title={copy.link}
            aria-label={copy.link}
            aria-keyshortcuts="Control+k Meta+k"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => beginLink()}
          >
            <Link2 size={16} aria-hidden />
          </Button>
        </div>
      )}
      {editing && (
        <div
          className="limo-link-tools"
          role="group"
          aria-label={copy.link}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === "Escape") {
              event.preventDefault()
              event.stopPropagation()
              cancel()
            } else if (event.key === "Enter" && event.target === address.current) {
              event.preventDefault()
              apply()
            }
          }}
        >
          <Input
            ref={address}
            aria-label={copy.address}
            placeholder="https://"
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
            inputMode="url"
            value={link.address}
            aria-invalid={link.invalid || undefined}
            aria-describedby={link.invalid ? errorId : undefined}
            onChange={(event) => setLink({ ...link, address: event.currentTarget.value, invalid: false })}
          />
          <div>
            <Button size="sm" aria-label={copy.apply} title={copy.apply} onClick={apply}>
              <Check size={16} aria-hidden />
            </Button>
            {link.href && (
              <Button
                variant="secondary"
                size="sm"
                aria-label={copy.remove}
                title={copy.remove}
                onClick={() => change(link, {})}
              >
                <Unlink size={16} aria-hidden />
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              aria-label={copy.cancel}
              title={copy.cancel}
              onClick={cancel}
            >
              <X size={16} aria-hidden />
            </Button>
          </div>
          {link.invalid && (
            <span id={errorId} role="alert">
              {copy.invalid}
            </span>
          )}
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
        onClick={(event) => {
          if (readOnly) return
          const anchor = (event.target as Element).closest("a")
          if (anchor) {
            event.preventDefault()
            beginLink(anchor)
          } else setLink(null)
        }}
        onKeyDown={(event) => {
          if (readOnly || event.nativeEvent.isComposing) return
          if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
            event.preventDefault()
            event.stopPropagation()
            beginLink()
          }
        }}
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
