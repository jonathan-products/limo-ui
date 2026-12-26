"use client"

import { DirectionProvider } from "@base-ui/react/direction-provider"
import { clsx } from "clsx"
import { ChevronDown } from "lucide-react"
import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type FocusEvent,
} from "react"
import { useLimoLocale } from "../locale.js"
import { DropdownMenu, type DropdownMenuItem } from "../overlays/anchored.js"
import { useCompositeDirection } from "../useCompositeDirection.js"
import { Button, type ControlSize } from "./actions.js"

export type OverflowListItem = Pick<DropdownMenuItem, "id" | "label" | "icon" | "disabled">

export interface OverflowListProps extends Omit<ComponentPropsWithoutRef<"div">, "children" | "onSelect"> {
  "aria-label": string
  /** Put higher priority actions first. IDs must be unique and stable across translations. */
  items: readonly OverflowListItem[]
  onSelect: (id: string) => void
  size?: ControlSize
  getMoreLabel?: (count: number) => string
}

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect

// Measure inert text and icon slots, never a second set of buttons or caller-supplied icons.
function Probes({
  items,
  size,
  measure,
}: Pick<OverflowListProps, "items" | "size"> & {
  measure: (count: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useLayout(() => {
    const row = ref.current
    if (!row || typeof ResizeObserver === "undefined") return
    const read = () => measure(fittingCount(row, items.length))
    read()
    const observer = new ResizeObserver(read)
    observer.observe(row)
    for (const element of row.children) observer.observe(element, { box: "border-box" })
    return () => observer.disconnect()
  }, [items, size, measure])

  return (
    <div className="limo-overflow-probes" aria-hidden="true" ref={ref}>
      <span className="limo-overflow-gap" />
      {items.map((item) => (
        <span className="limo-button" data-size={size} data-variant="secondary" key={item.id}>
          {item.icon && <span className="limo-overflow-icon" />}
          {item.label}
        </span>
      ))}
      {Array.from({ length: String(items.length).length }, (_, i) => (
        <span className="limo-button limo-overflow-count" data-size={size} data-variant="secondary" key={i}>
          +{"0".repeat(i + 1)}
          <span className="limo-overflow-icon" />
        </span>
      ))}
    </div>
  )
}

function fittingCount(row: HTMLElement, total: number) {
  const available = row.getBoundingClientRect().width
  if (!available) return total
  const [gap, ...widths] = Array.from(row.children, (node) => node.getBoundingClientRect().width)
  let used = 0
  let visible = 0
  for (let index = 0; index < total; index++) {
    used += widths[index] + (index === 0 ? 0 : gap)
    if (used > available) break
    const hidden = total - index - 1
    // Check every prefix. The last action can cost less room than a count plus its chevron.
    const reserve = hidden ? gap + widths[total + String(hidden).length - 1] : 0
    if (used + reserve <= available) visible = index + 1
  }
  return visible
}

function useActionFocus(items: readonly OverflowListItem[]) {
  const focused = useRef<{ node: HTMLElement; index: number; id?: string } | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const remember = ({ target }: FocusEvent<HTMLDivElement>) => {
    const menu = target.closest('[role="menu"]')
    const buttons = list.current!.querySelectorAll("button")
    const index = menu
      ? buttons.length - 1 + Array.from(menu.querySelectorAll('[role="menuitem"]')).indexOf(target)
      : Array.from<Element>(buttons).indexOf(target)
    focused.current = {
      node: target,
      index,
      id: target.hasAttribute("aria-haspopup") ? undefined : items[index]?.id,
    }
  }

  // A removed focused node doesn't emit a React blur. Never pull focus back from another control.
  useLayout(() => {
    const previous = focused.current
    const row = list.current
    if (!previous || !row) return
    const folded = previous.node.hasAttribute("aria-haspopup") && previous.id !== undefined
    if (previous.node.isConnected && !folded) return
    const { activeElement, body } = row.ownerDocument
    if (activeElement !== body && activeElement !== previous.node) return
    const index = items.findIndex((item) => item.id === previous.id)
    if (previous.node.isConnected && index === -1) {
      focused.current = { ...previous, id: undefined }
      return
    }
    const buttons = Array.from(row.querySelectorAll("button"))
    const start = index === -1 ? previous.index : index
    const next = buttons.find((button, i) => i >= start && !button.disabled)
    const destination = next ?? buttons.filter((button) => !button.disabled).at(-1)
    if (!destination || destination === previous.node) return
    destination.focus()
    // Only an automatic handoff to +N keeps the original identity through a later expansion.
    if (
      index !== -1 &&
      destination.hasAttribute("aria-haspopup") &&
      row.ownerDocument.activeElement === destination
    ) {
      focused.current = { node: destination, index: buttons.indexOf(destination), id: previous.id }
    }
  })
  return {
    list,
    remember,
    clear: () => {
      focused.current = null
    },
  }
}

type ActionProps = Pick<OverflowListProps, "items" | "onSelect" | "size" | "getMoreLabel">

function MoreActions({
  items,
  onSelect,
  size,
  getMoreLabel,
  direction,
}: ActionProps & { direction: "ltr" | "rtl" }) {
  const { locale } = useLimoLocale()
  const more = locale === "zh-CN" ? "更多操作" : "More actions"
  return (
    <DirectionProvider direction={direction}>
      <DropdownMenu
        className="limo-overflow-menu"
        style={{ direction }}
        align="end"
        items={items.map(({ id, label, icon, disabled }) => ({
          id,
          label,
          icon: icon && (
            <span className="limo-overflow-icon" aria-hidden="true">
              {icon}
            </span>
          ),
          disabled,
        }))}
        onSelect={onSelect}
        trigger={
          <Button
            variant="secondary"
            size={size}
            className="limo-overflow-count"
            aria-label={getMoreLabel?.(items.length) ?? `${more} (+${items.length})`}
          >
            <bdi dir="ltr">+{items.length}</bdi>
            <ChevronDown className="limo-menu-chevron limo-overflow-icon" aria-hidden="true" />
          </Button>
        }
      />
    </DirectionProvider>
  )
}

function ActionRow({ items, onSelect, size, getMoreLabel, dir }: ActionProps & { dir?: string }) {
  const { ref: group, direction } = useCompositeDirection(dir)
  const { list, remember, clear } = useActionFocus(items)
  const [measured, setMeasured] = useState<number>()
  const limit = measured ?? items.length
  return (
    <div ref={group} className="limo-overflow-track">
      <div className="limo-overflow-row" ref={list} onFocusCapture={remember} onBlurCapture={clear}>
        {items.slice(0, limit).map((item) => (
          <Button
            key={item.id}
            variant="secondary"
            size={size}
            disabled={item.disabled}
            onClick={() => onSelect(item.id)}
          >
            {item.icon && (
              <span className="limo-overflow-icon" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span>{item.label}</span>
          </Button>
        ))}
        {limit < items.length && (
          <MoreActions
            key={limit}
            items={items.slice(limit)}
            onSelect={onSelect}
            getMoreLabel={getMoreLabel}
            size={size}
            direction={direction}
          />
        )}
      </div>
      <Probes items={items} measure={setMeasured} size={size} />
    </div>
  )
}

/** A single action row that moves lower-priority actions into an accessible menu as space runs out. */
export const OverflowList = forwardRef<HTMLDivElement, OverflowListProps>(function OverflowList(
  { items, onSelect, size = "md", getMoreLabel, className, ...props },
  ref,
) {
  if (!items.length) return null
  return (
    <div {...props} ref={ref} role="group" className={clsx("limo-overflow-list", className)}>
      <ActionRow
        items={items}
        onSelect={onSelect}
        size={size}
        dir={props.dir}
        getMoreLabel={getMoreLabel}
      />
    </div>
  )
})
