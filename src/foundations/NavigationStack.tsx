"use client"

import { clsx } from "clsx"
import { ChevronLeft } from "lucide-react"
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { useLimoLocale } from "../locale.js"

export interface NavigationStackActions {
  /** Push a known screen that isn't already on this path. */
  push: (id: string) => void
  back: () => void
  backToRoot: () => void
  /** Zero-based depth. */
  depth: number
  /** Pause any screen-specific subscriptions when inactive. */
  active: boolean
}

export interface NavigationStackScreen {
  /** A stable, unique ID. Removing a screen releases its local draft. */
  id: string
  title: string
  render: (actions: NavigationStackActions) => ReactNode
}

export interface NavigationStackProps {
  label: string
  /** First screen is the root. Visited screens stay mounted while defined. */
  screens: readonly NavigationStackScreen[]
  /** Full path of IDs including the root. Invalid tails stop at the last valid screen. */
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (path: string[]) => void
  className?: string
}

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

function resolvePath(screens: readonly NavigationStackScreen[], ids: readonly string[]) {
  const root = screens[0]
  if (!root) return []
  const path = [root.id]
  for (const id of ids.slice(1)) {
    if (ids[0] !== root.id || path.includes(id) || !screens.some((screen) => screen.id === id)) break
    path.push(id)
  }
  return path
}

function useScreenFocus(path: readonly string[]) {
  const host = useRef<HTMLElement>(null)
  const previous = useRef(path)
  const targets = useRef(new Map<string, HTMLElement>())
  const current = path.at(-1)
  const remember = (element: HTMLElement) => {
    if (current !== undefined) targets.current.set(current, element)
  }
  useLayout(() => {
    const stack = host.current
    const last = previous.current
    previous.current = path
    for (const [id, node] of targets.current) {
      if (!stack?.contains(node)) targets.current.delete(id)
    }
    if (!stack || current === undefined || last.at(-1) === current) return
    const focus = stack.ownerDocument.activeElement
    if (focus && focus !== stack.ownerDocument.body && !stack.contains(focus)) return
    const page = stack.querySelector<HTMLElement>(
      ":scope > .limo-adaptive > .limo-stack-pages > [data-stack-active]",
    )
    if (page?.contains(focus)) return
    const source = last.includes(current) && targets.current.get(current)
    if (source && page?.contains(source)) source.focus({ preventScroll: true })
    if (!page?.contains(stack.ownerDocument.activeElement))
      page?.querySelector<HTMLElement>("[data-stack-title]")?.focus({ preventScroll: true })
  })
  return { host, remember }
}

export function NavigationStack({
  screens,
  label,
  value,
  defaultValue = [],
  onValueChange,
  className,
}: NavigationStackProps) {
  const { locale } = useLimoLocale()
  const [saved, setSaved] = useState(defaultValue)
  const path = resolvePath(screens, value ?? saved)
  const current = path.at(-1)
  const { host, remember } = useScreenFocus(path)
  const [initial] = useState(current)
  const [visited, setVisited] = useState(path)
  const history = visited.filter((id) => screens.some((screen) => screen.id === id))
  const pages = [...history, ...path.filter((id) => !history.includes(id))]
  if (pages.length !== visited.length || pages.some((id, i) => id !== visited[i])) setVisited(pages)
  if (current === undefined) return null

  function change(next: string[]) {
    if (value === undefined) setSaved(next)
    onValueChange?.(next)
  }
  function push(id: string) {
    if (!path.includes(id) && screens.some((screen) => screen.id === id)) change([...path, id])
  }
  function back() {
    if (path.length > 1) change(path.slice(0, -1))
  }
  function backToRoot() {
    if (path.length > 1) change(path.slice(0, 1))
  }
  function escape(event: KeyboardEvent<HTMLElement>) {
    if (
      event.key !== "Escape" ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229 ||
      path.length === 1
    )
      return
    event.stopPropagation()
    event.preventDefault()
    back()
  }

  return (
    <section
      ref={host}
      className={clsx("limo-navigation-stack", className)}
      aria-label={label}
      onKeyDown={escape}
    >
      <AdaptiveHeight contentClassName="limo-stack-pages">
        {pages.map((id) => {
          const screen = screens.find((item) => item.id === id)!
          const depth = path.indexOf(id)
          const active = id === current
          const parent =
            depth > 0
              ? screens.find((item) => item.id === path[depth - 1])
              : depth < 0
                ? screens[0]
                : undefined
          const actions = { depth, active, push, back, backToRoot }
          return (
            <div
              className="limo-stack-page"
              key={id}
              data-stack-active={active || undefined}
              data-stack-pushed={(active && initial !== current) || undefined}
              data-position={active ? "current" : depth < 0 ? "ahead" : "behind"}
              aria-hidden={!active || undefined}
              ref={(node) => {
                node?.toggleAttribute("inert", !active)
              }}
              onFocusCapture={(event) => {
                if (active) remember(event.target)
              }}
              onClickCapture={(event) => {
                if (!active) {
                  event.preventDefault()
                  event.stopPropagation()
                  return
                }
                // Safari may activate a button without focusing it.
                const target = (event.target as Element).closest<HTMLElement>("button,a,[tabindex]")
                if (target) remember(target)
              }}
            >
              <div className="limo-stack-bar">
                {parent && (
                  <button
                    type="button"
                    onClick={back}
                    aria-label={(locale === "zh-CN" ? "返回 " : "Back to ") + parent.title}
                  >
                    <ChevronLeft size={21} aria-hidden />
                  </button>
                )}
                <h3 tabIndex={-1} data-stack-title="">
                  {screen.title}
                </h3>
              </div>
              <fieldset className="limo-stack-body" disabled={!active}>
                <div>{screen.render(actions)}</div>
              </fieldset>
            </div>
          )
        })}
      </AdaptiveHeight>
    </section>
  )
}
