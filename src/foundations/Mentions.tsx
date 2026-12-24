"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Textarea, type TextareaProps } from "../controls/fields.js"

const mentionsMessages = { en: "Mention suggestions", "zh-CN": "提及建议" } satisfies Record<
  LimoLocale,
  string
>

export interface MentionOption {
  /** Unique handle, using letters, marks, numbers, underscores, or hyphens. */
  value: string
  label: string
  disabled?: boolean
}

export interface MentionsProps extends Omit<TextareaProps, "children" | "value" | "defaultValue"> {
  options: readonly MentionOption[]
  value?: string
  defaultValue?: string
  suggestionsLabel?: string
  /** Receives the full edited text from typing or inserting a mention. */
  onValueChange?: (value: string) => void
  /** Receives the selected option. The input stays controlled through onValueChange. */
  onMentionSelect?: (option: MentionOption) => void
}

type Cursor = { text: string; start: number; end: number }
type Token = { start: number; end: number; query: string }
type Replacement = { text: string; caret: number }

const handle = /^[\p{L}\p{M}\p{N}_-]+$/u
const tokenBeforeCaret = /(?:^|[\s\p{Ps}\p{Pi}])@([\p{L}\p{M}\p{N}_-]*)$/u
const tokenAfterCaret = /^[\p{L}\p{M}\p{N}_-]*/u
const useCaretLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect

function currentToken({ text, start, end }: Cursor): Token | null {
  if (start !== end) return null
  const match = tokenBeforeCaret.exec(text.slice(0, start))
  if (!match) return null
  const suffix = tokenAfterCaret.exec(text.slice(start))?.[0] ?? ""
  return { start: start - match[1].length - 1, end: start + suffix.length, query: match[1].toLowerCase() }
}

function replaceToken(text: string, token: Token, value: string, maxLength: number): Replacement | null {
  const after = text.slice(token.end)
  const prefix = text.slice(0, token.start) + "@" + value
  if (prefix.length + after.length > maxLength) return null
  if (!after && prefix.length < maxLength) return { text: prefix + " ", caret: prefix.length + 1 }
  return { text: prefix + after, caret: prefix.length + (/^[ \t]/.test(after) ? 1 : 0) }
}

function readCursor(input: HTMLTextAreaElement): Cursor {
  return { text: input.value, start: input.selectionStart, end: input.selectionEnd }
}

function sameCursor(a: Cursor | null, b: Cursor | null) {
  return (
    a === b || (a !== null && b !== null && a.text === b.text && a.start === b.start && a.end === b.end)
  )
}

export const Mentions = forwardRef<HTMLTextAreaElement, MentionsProps>(function Mentions(
  {
    options,
    value,
    defaultValue = "",
    suggestionsLabel,
    onChange,
    onValueChange,
    onMentionSelect,
    onBlur,
    onFocus,
    onSelect,
    onKeyDown,
    onCompositionStart,
    onCompositionEnd,
    maxLength,
    form,
    disabled,
    readOnly,
    "aria-controls": ariaControls,
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const controlled = value !== undefined
  const [localText, setLocalText] = useState(defaultValue)
  const text = (value ?? localText).replace(/\r\n?/g, "\n")
  const [cursor, setCursor] = useState<Cursor | null>(null)
  const [dismissed, setDismissed] = useState<Cursor | null>(null)
  const [active, setActive] = useState<{ cursor: Cursor; value: string } | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const composing = useRef(false)
  const pending = useRef<Replacement | null>(null)
  const listId = useId()
  const limit = maxLength != null && maxLength >= 0 ? maxLength : Infinity
  useImperativeHandle(ref, () => inputRef.current!, [])

  useEffect(() => {
    const input = inputRef.current
    const owner = input?.form
    if (!owner || controlled) return
    const reset = (event: Event) => {
      queueMicrotask(() => {
        if (event.defaultPrevented || inputRef.current !== input) return
        setLocalText(defaultValue)
        setCursor(null)
      })
    }
    owner.addEventListener("reset", reset)
    return () => owner.removeEventListener("reset", reset)
  }, [controlled, defaultValue, form])

  useCaretLayoutEffect(() => {
    const replacement = pending.current
    pending.current = null
    if (replacement?.text === text)
      inputRef.current?.setSelectionRange(replacement.caret, replacement.caret)
  })

  const cursorText = cursor?.text
  useEffect(() => {
    // Caret tracking pauses during composition. Clear dismissal once an edit is settled.
    if (cursorText === text) setDismissed((previous) => (previous?.text === text ? previous : null))
  }, [cursorText, text])

  const token =
    !disabled && !readOnly && cursor?.text === text && !sameCursor(cursor, dismissed)
      ? currentToken(cursor)
      : null
  const matches = token
    ? options.filter(
        (option) =>
          handle.test(option.value) &&
          (option.label.toLowerCase().includes(token.query) ||
            option.value.toLowerCase().includes(token.query)) &&
          replaceToken(text, token, option.value, limit) !== null,
      )
    : []
  const enabled = matches.filter((option) => !option.disabled)
  const activeValue = active?.cursor === cursor ? active?.value : undefined
  const index = matches.findIndex((option) => option.value === activeValue && !option.disabled)
  const open = matches.length > 0
  const optionId = (position: number) => listId + "-" + position

  useEffect(() => {
    if (index >= 0) {
      inputRef.current?.ownerDocument
        .getElementById(listId + "-" + index)
        ?.scrollIntoView?.({ block: "nearest" })
    }
  }, [index, listId])

  function track(input: HTMLTextAreaElement) {
    if (composing.current || input.ownerDocument.activeElement !== input) return
    const next = readCursor(input)
    setCursor((previous) => (sameCursor(previous, next) ? previous : next))
  }

  function update(next: string) {
    if (!controlled) setLocalText(next)
    onValueChange?.(next)
  }

  function choose(option: MentionOption) {
    const input = inputRef.current
    if (!input || option.disabled || input.matches(":disabled") || input.readOnly || composing.current)
      return
    const live = readCursor(input)
    if (!sameCursor(cursor, live) || !token) return
    const replacement = replaceToken(live.text, token, option.value, limit)
    if (!replacement) return
    pending.current = replacement
    setDismissed({ text: replacement.text, start: replacement.caret, end: replacement.caret })
    setCursor(null)
    update(replacement.text)
    onMentionSelect?.(option)
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDown?.(event)
    if (
      !open ||
      !cursor ||
      event.defaultPrevented ||
      composing.current ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return
    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      setDismissed(cursor)
      setActive(null)
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && enabled.length > 0) {
      event.preventDefault()
      const previous = enabled.findIndex((option) => option.value === activeValue)
      const direction = event.key === "ArrowDown" ? 1 : -1
      const next =
        previous < 0
          ? direction === 1
            ? 0
            : enabled.length - 1
          : (previous + direction + enabled.length) % enabled.length
      setActive({ cursor, value: enabled[next].value })
    } else if (event.key === "Enter" && index !== -1) {
      event.preventDefault()
      choose(matches[index])
    }
  }

  return (
    <div className="limo-mentions">
      <Textarea
        {...props}
        ref={inputRef}
        form={form}
        value={text}
        disabled={disabled}
        readOnly={readOnly}
        maxLength={maxLength}
        aria-autocomplete="list"
        aria-controls={[ariaControls, open ? listId : undefined].filter(Boolean).join(" ") || undefined}
        aria-activedescendant={index >= 0 ? optionId(index) : undefined}
        onFocus={(event) => {
          onFocus?.(event)
          setDismissed(null)
          track(event.currentTarget)
        }}
        onBlur={(event) => {
          onBlur?.(event)
          setCursor(null)
          setActive(null)
        }}
        onChange={(event) => {
          onChange?.(event)
          if (event.defaultPrevented) return
          track(event.currentTarget)
          update(event.currentTarget.value)
        }}
        onSelect={(event) => {
          onSelect?.(event)
          track(event.currentTarget)
        }}
        onCompositionStart={(event) => {
          composing.current = true
          setCursor(null)
          setActive(null)
          onCompositionStart?.(event)
        }}
        onCompositionEnd={(event) => {
          composing.current = false
          onCompositionEnd?.(event)
          track(event.currentTarget)
        }}
        onKeyDown={keyDown}
      />
      <div className="limo-mentions-popup" data-open={open || undefined}>
        <AdaptiveHeight className="limo-mentions-results">
          {open && (
            <ul
              id={listId}
              role="listbox"
              aria-label={suggestionsLabel ?? mentionsMessages[locale]}
              className="limo-mentions-list"
            >
              {matches.map((option, position) => (
                <li
                  id={optionId(position)}
                  key={option.value}
                  role="option"
                  aria-label={option.label + " @" + option.value}
                  aria-disabled={option.disabled || undefined}
                  aria-selected={position === index}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                >
                  <span>{option.label} </span>
                  <small>@{option.value}</small>
                </li>
              ))}
            </ul>
          )}
        </AdaptiveHeight>
      </div>
    </div>
  )
})
