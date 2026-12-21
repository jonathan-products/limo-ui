import { useEffect, useRef, type RefObject } from "react"

export function useFormReset(
  inputRef: RefObject<HTMLInputElement | HTMLButtonElement | null>,
  form: string | undefined,
  onReset: (() => void) | undefined,
) {
  const callback = useRef(onReset)
  useEffect(() => {
    callback.current = onReset
  }, [onReset])

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    // The host can replace an external form without remounting the input.
    const root = input.getRootNode()
    const pending = new Set<ReturnType<typeof setTimeout>>()
    const reset = (event: Event) => {
      const owner = input.form
      if (event.target !== owner || !callback.current || event.defaultPrevented) return

      // Browser-initiated reset can run microtasks between bubble listeners.
      const timer = setTimeout(() => {
        pending.delete(timer)
        if (!event.defaultPrevented && inputRef.current === input && input.form === owner) callback.current?.()
      }, 0)
      pending.add(timer)
    }
    root.addEventListener("reset", reset, true)
    return () => {
      root.removeEventListener("reset", reset, true)
      pending.forEach((timer) => clearTimeout(timer))
    }
  }, [inputRef, form])
}
