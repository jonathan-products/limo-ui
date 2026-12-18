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
    const owner = inputRef.current?.form
    if (!owner) return
    const pending = new Set<ReturnType<typeof setTimeout>>()
    const reset = (event: Event) => {
      if (!callback.current || event.defaultPrevented) return

      // Browser-initiated reset can run microtasks between bubble listeners.
      const timer = setTimeout(() => {
        pending.delete(timer)
        if (!event.defaultPrevented && inputRef.current?.form === owner) callback.current?.()
      }, 0)
      pending.add(timer)
    }
    owner.addEventListener("reset", reset)
    return () => {
      owner.removeEventListener("reset", reset)
      pending.forEach((timer) => clearTimeout(timer))
    }
  }, [inputRef, form])
}
