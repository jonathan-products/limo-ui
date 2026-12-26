"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { useLimoLocale } from "../locale.js"
import type { ChatMessage } from "./chat.js"

const useClientLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect
const tailThreshold = 24
const rejoinWindow = 500
type TailMode = "pinned" | "detached" | "unseen"

function getTailUpdates(previous: readonly ChatMessage[], messages: readonly ChatMessage[]) {
  const seen = new Set(previous.map(({ id }) => id))
  let newUser = false
  let newOutput = false
  for (let index = messages.length - 1; index >= 0; index--) {
    const message = messages[index]
    if (seen.has(message.id)) break
    newOutput = true
    if (message.role === "user") newUser = true
  }

  return { newUser, newOutput }
}

function readOutput(content: HTMLDivElement | null) {
  const row = content?.lastElementChild
  if (!row || row.getAttribute("data-role") === "user") return
  // The library's translated role prefix is not part of the model output.
  // Ignore only that owned node, preserving the host's entire message content.
  const prefix = row.firstElementChild
  const prefixLength = prefix?.hasAttribute("data-limo-role-label") ? (prefix.textContent?.length ?? 0) : 0
  return {
    row,
    text: row.textContent?.slice(prefixLength),
    width: row.clientWidth,
    height: row.scrollHeight,
  }
}

export function useChatTail(messages: readonly ChatMessage[], loading: boolean, visible: boolean) {
  const { locale } = useLimoLocale()
  const lastLocale = useRef(locale)
  const log = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const control = useRef<HTMLButtonElement>(null)
  const lastMessages = useRef<readonly ChatMessage[]>([])
  const lastOutput = useRef<ReturnType<typeof readOutput>>(undefined)
  const rejoinTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const jumpScroll = useRef<{ target: number; top: number } | null>(null)
  const mode = useRef<TailMode>("pinned")
  const [state, setState] = useState<TailMode>("pinned")

  const returnControlFocus = useCallback(() => {
    const button = control.current
    if (button?.ownerDocument.activeElement === button) log.current?.focus({ preventScroll: true })
  }, [])

  const setControl = useCallback(
    (button: HTMLButtonElement | null) => {
      if (!button) returnControlFocus()
      control.current = button
    },
    [returnControlFocus],
  )

  const changeMode = useCallback(
    (next: TailMode) => {
      if (mode.current === next) return
      if (next === "pinned") returnControlFocus()
      mode.current = next
      setState(next)
    },
    [returnControlFocus],
  )

  const pin = useCallback(
    (behavior: ScrollBehavior = "instant") => {
      const viewport = log.current
      changeMode("pinned")
      jumpScroll.current = null
      if (!viewport?.clientHeight) return
      const target = viewport.scrollHeight - viewport.clientHeight
      if (target <= viewport.scrollTop + 1) return
      if (behavior === "smooth") jumpScroll.current = { target, top: viewport.scrollTop }
      viewport.scrollTo({ top: target, behavior })
    },
    [changeMode],
  )

  const synchronize = useCallback(
    (newOutput = false) => {
      const viewport = log.current
      if (!viewport?.clientHeight) return
      // Prepending history and rewrapping existing text can both grow the log.
      const previous = lastOutput.current
      const output = readOutput(content.current)
      lastOutput.current = output
      const changed =
        output &&
        previous?.row === output.row &&
        (previous.text !== output.text ||
          (previous.width === output.width && output.height > previous.height))
      const target = viewport.scrollHeight - viewport.clientHeight

      if (mode.current === "pinned" || target - viewport.scrollTop < tailThreshold) {
        // Finish a return against the new tail if output arrives during the smooth scroll.
        if (jumpScroll.current?.target !== target) pin()
      } else if (newOutput || changed) {
        changeMode("unseen")
      }
    },
    [changeMode, pin],
  )

  const cancelRejoin = useCallback(() => {
    clearTimeout(rejoinTimer.current)
    rejoinTimer.current = undefined
  }, [])
  useEffect(() => cancelRejoin, [cancelRejoin])

  useClientLayoutEffect(() => {
    const { newUser, newOutput } = getTailUpdates(lastMessages.current, messages)
    if (lastLocale.current !== locale) {
      // A localized message body can change text and height without a new reply.
      // A new id or additional tokens appended to the same output still count.
      const priorText = lastOutput.current?.text
      const next = readOutput(content.current)
      if (!priorText || !next?.text?.startsWith(priorText) || next.text === priorText) {
        lastOutput.current = next
      }
      lastLocale.current = locale
    }
    lastMessages.current = messages
    if (!visible) {
      lastOutput.current = undefined
      cancelRejoin()
      jumpScroll.current = null
      changeMode("pinned")
      return
    }
    if (newUser) {
      // Native keyboard scrolling can finish after the composer has submitted a new turn.
      if (mode.current !== "pinned") {
        cancelRejoin()
        rejoinTimer.current = setTimeout(cancelRejoin, rejoinWindow)
      }
      pin()
    }
    synchronize(newOutput)
  }, [messages, loading, visible, changeMode, pin, synchronize, cancelRejoin, locale])

  const onScroll = useCallback(() => {
    const viewport = log.current
    if (!viewport) return
    const { scrollTop, scrollHeight, clientHeight } = viewport
    const gap = scrollHeight - clientHeight - scrollTop
    if (rejoinTimer.current !== undefined && gap > 1) {
      pin()
      return
    }
    const returning = jumpScroll.current
    if (returning && gap > 1 && scrollTop >= returning.top) {
      returning.top = scrollTop
      return
    }
    jumpScroll.current = null
    if (gap < tailThreshold) changeMode("pinned")
    else if (mode.current === "pinned") changeMode("detached")
  }, [changeMode, pin])

  const noteScrollIntent = useCallback(() => {
    cancelRejoin()
    jumpScroll.current = null
  }, [cancelRejoin])

  useEffect(() => {
    const viewport = log.current
    const inner = content.current
    if (!visible || !viewport || !inner) return
    const settleScroll = () => {
      if (rejoinTimer.current !== undefined) return
      jumpScroll.current = null
      onScroll()
    }
    const Observer = viewport.ownerDocument.defaultView?.ResizeObserver
    const observer = Observer && new Observer(() => synchronize())
    observer?.observe(viewport)
    observer?.observe(inner)
    viewport.addEventListener("scrollend", settleScroll)
    return () => {
      observer?.disconnect()
      viewport.removeEventListener("scrollend", settleScroll)
    }
  }, [visible, synchronize, onScroll])

  function jump() {
    const reduce = log.current?.ownerDocument.defaultView?.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches
    pin(reduce ? "instant" : "smooth")
  }

  return { log, content, setControl, state, onScroll, jump, noteScrollIntent, pin, mode }
}
