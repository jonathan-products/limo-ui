import { useEffect, type RefObject } from "react"

export function useFormReset(
  inputRef: RefObject<HTMLInputElement | HTMLButtonElement | null>,
  form: string | undefined,
  onReset: (() => void) | undefined,
) {
  useEffect(() => {
    const owner = inputRef.current?.form
    if (!owner || !onReset) return
    const reset = (event: Event) => {
      queueMicrotask(() => {
        if (!event.defaultPrevented) onReset()
      })
    }
    owner.addEventListener("reset", reset)
    return () => owner.removeEventListener("reset", reset)
  }, [inputRef, form, onReset])
}
