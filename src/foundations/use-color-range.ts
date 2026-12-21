"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type SyntheticEvent } from "react"
import { useFormReset } from "./form-reset.js"

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

interface ColorRangeOptions {
  value?: number
  defaultValue: number
  normalize: (value: number) => number
  onValueChange?: (value: number) => void
  form?: string
}

export function useColorRange({ value, defaultValue, normalize, onValueChange, form }: ColorRangeOptions) {
  const input = useRef<HTMLInputElement>(null)
  const initial = normalize(defaultValue)
  const controlled = value !== undefined
  const [local, setLocal] = useState(initial)
  const [direction, setDirection] = useState<"ltr" | "rtl">()
  const current = controlled ? normalize(value) : local

  const sync = useCallback(() => {
    const control = input.current
    if (control) setLocal(control.valueAsNumber)
  }, [])

  // Native form reset restores the uncontrolled range synchronously. Read the
  // live value afterward so the readout also reflects any immediate edit.
  useFormReset(input, form, controlled ? undefined : sync)
  useLayout(() => {
    if (!controlled) sync()
  }, [controlled, initial, sync])

  // React's change tracker may still hold a value from before native reset.
  const change = (event: SyntheticEvent<HTMLInputElement>) => {
    const control = event.currentTarget
    const next = normalize(control.valueAsNumber)
    if (control.matches(":disabled") || (controlled && next === current)) return
    if (!controlled) setLocal(next)
    onValueChange?.(next)
  }

  useLayout(() => {
    const control = input.current
    if (!control) return
    const document = control.ownerDocument
    const view = document.defaultView
    if (!view) return

    const readDirection = () => {
      const next = view.getComputedStyle(control).direction
      setDirection(next === "ltr" || next === "rtl" ? next : undefined)
    }

    const text = new view.MutationObserver(readDirection)
    let textScope: Element | null = null
    const refresh = () => {
      readDirection()
      const ancestor = control.closest('[dir="ltr" i], [dir="rtl" i], [dir="auto" i]')
      // An automatic direction can reverse when the first strong letter changes.
      const scope = ancestor?.matches('[dir="auto" i]') ? ancestor : null
      if (scope === textScope) return
      text.disconnect()
      textScope = scope
      if (scope) text.observe(scope, { subtree: true, childList: true, characterData: true })
    }

    const attributes = new view.MutationObserver((changes) => {
      // data-direction reflects this calculation. Host CSS can use any other attribute.
      if (
        changes.some(
          ({ target, attributeName }) => target !== control || attributeName !== "data-direction",
        )
      ) {
        refresh()
      }
    })
    attributes.observe(control, { attributes: true })
    for (let parent = control.parentElement; parent; parent = parent.parentElement) {
      attributes.observe(parent, { attributes: true })
    }
    view.addEventListener("resize", readDirection)
    refresh()
    return () => {
      attributes.disconnect()
      text.disconnect()
      view.removeEventListener("resize", readDirection)
    }
  }, [])

  return {
    current,
    inputProps: {
      ref: input,
      "data-direction": direction,
      form,
      value: controlled ? current : undefined,
      defaultValue: controlled ? undefined : initial,
      onChange: controlled ? change : undefined,
      onInput: controlled ? undefined : change,
    },
  }
}
