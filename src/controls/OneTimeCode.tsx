"use client"

import { clsx } from "clsx"
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ClipboardEvent,
} from "react"

export interface OneTimeCodeProps extends Omit<
  ComponentPropsWithoutRef<"input">,
  | "children"
  | "defaultValue"
  | "inputMode"
  | "maxLength"
  | "minLength"
  | "onChange"
  | "pattern"
  | "size"
  | "type"
  | "value"
> {
  /** Use 1–8 digits. Defaults to six. */
  length?: number
  value?: string
  defaultValue?: string
  invalid?: boolean
  onValueChange?: (value: string) => void
  onComplete?: (value: string) => void
}

const fallbackLength = 6
const digits = (text: string) => text.replace(/[^0-9]/g, "")

type CodeCellProps = {
  index: number
  character: string | undefined
  cursor: number
}

function CodeCell({ index, character, cursor }: CodeCellProps) {
  return (
    <span
      className="limo-code-cell"
      data-filled={character ? "" : undefined}
      data-current={cursor === index ? "" : undefined}
    >
      <span className="limo-code-digit">{character ?? "·"}</span>
    </span>
  )
}

export const OneTimeCode = forwardRef<HTMLInputElement, OneTimeCodeProps>(function OneTimeCode(
  {
    length = fallbackLength,
    value,
    defaultValue = "",
    invalid,
    className,
    disabled,
    form,
    autoComplete = "one-time-code",
    onValueChange,
    onComplete,
    onPaste,
    onFocus,
    onSelect,
    "aria-invalid": ariaInvalid,
    ...props
  },
  ref,
) {
  const count = Number.isInteger(length) && length > 0 && length <= 8 ? length : fallbackLength
  const controlled = value !== undefined
  const [localValue, setLocalValue] = useState(() => digits(defaultValue).slice(0, count))
  const code = digits(value ?? localValue).slice(0, count)
  if (!controlled && code !== localValue) setLocalValue(code)
  const inputRef = useRef<HTMLInputElement>(null)
  const [cursor, setCursor] = useState(code.length)
  const current = Math.min(cursor, code.length, count - 1)
  const status = ariaInvalid ?? (invalid || undefined)
  useImperativeHandle(ref, () => inputRef.current!, [])

  useEffect(() => {
    const owner = inputRef.current?.form
    if (!owner || controlled) return

    const reset = (event: Event) => {
      queueMicrotask(() => {
        if (event.defaultPrevented) return
        const next = digits(defaultValue).slice(0, count)
        setLocalValue(next)
        setCursor(next.length)
      })
    }

    owner.addEventListener("reset", reset)
    return () => owner.removeEventListener("reset", reset)
  }, [controlled, count, defaultValue, form])

  function commit(next: string, position: number) {
    setCursor(position)
    if (next === code) return
    if (!controlled) setLocalValue(next)
    onValueChange?.(next)
    if (next.length === count) onComplete?.(next)
  }

  function paste(event: ClipboardEvent<HTMLInputElement>) {
    onPaste?.(event)
    if (event.defaultPrevented || props.readOnly) return
    event.preventDefault()
    const input = event.currentTarget
    const start = input.selectionStart ?? code.length
    const end = input.selectionEnd ?? start
    const inserted = digits(event.clipboardData.getData("text")).slice(0, count - code.length + end - start)
    if (!inserted) return

    const next = code.slice(0, start) + inserted + code.slice(end)
    const position = start + inserted.length
    if (!controlled) input.value = next
    commit(next, position)
    // A parent may also accept this edit through a controlled value. After it has
    // rendered, position the caret if that edit is still the current value.
    queueMicrotask(() => {
      if (input.value === next) input.setSelectionRange(position, position)
    })
  }

  return (
    <span className={clsx("limo-code", className)} style={{ "--limo-code-length": count } as CSSProperties}>
      <span className="limo-code-cells" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <CodeCell key={index} index={index} character={code[index]} cursor={current} />
        ))}
        <span className="limo-code-indicator" style={{ "--limo-code-index": current } as CSSProperties} />
      </span>
      <input
        {...props}
        ref={inputRef}
        className="limo-code-input"
        type="text"
        inputMode="numeric"
        dir="ltr"
        form={form}
        disabled={disabled}
        aria-invalid={status}
        autoComplete={autoComplete}
        minLength={count}
        maxLength={count}
        pattern={`[0-9]{${count}}`}
        value={code}
        onChange={(event) => {
          const input = event.currentTarget
          const text = input.value
          const next = digits(text).slice(0, count)
          const position = Math.min(
            digits(text.slice(0, input.selectionStart ?? text.length)).length,
            count,
          )
          if (next !== text) {
            input.value = next
            input.setSelectionRange(position, position)
          }
          commit(next, position)
        }}
        onPaste={paste}
        onFocus={(event) => {
          setCursor(event.currentTarget.selectionStart ?? code.length)
          onFocus?.(event)
        }}
        onSelect={(event) => {
          setCursor(event.currentTarget.selectionStart ?? code.length)
          onSelect?.(event)
        }}
      />
    </span>
  )
})
