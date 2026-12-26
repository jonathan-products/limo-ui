"use client"

import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group"
import { Form as BaseForm } from "@base-ui/react/form"
import { ArrowDown, ArrowUp, Check, GripVertical, Trash2, X } from "lucide-react"
import { ReorderList } from "../ReorderList.js"
import { clsx } from "clsx"
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type MouseEvent as ReactMouseEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ComponentPropsWithoutRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react"
import { useLimoLocale, type LimoLocale } from "../locale.js"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox, type ChoiceOption } from "../controls/choices.js"

const formMessages = {
  en: {
    add: "Add item",
    remove: "Remove",
    removeItem: (index: number) => "Remove item " + (index + 1),
    heading: "Check the following fields",
  },
  "zh-CN": {
    add: "添加项目",
    remove: "移除",
    removeItem: (index: number) => "移除项目 " + (index + 1),
    heading: "请检查以下字段",
  },
} satisfies Record<
  LimoLocale,
  { add: string; remove: string; removeItem: (index: number) => string; heading: string }
>

type FormValues = Record<string, unknown>

export interface FormProps<Values extends FormValues = FormValues> extends Omit<
  BaseForm.Props<Values>,
  "className" | "render" | "ref"
> {
  className?: string
}

export const Form = forwardRef<HTMLFormElement, FormProps>(function Form(
  { className, children, ...props },
  ref,
) {
  return (
    <BaseForm {...props} ref={ref} className={clsx("limo-form", className)}>
      <AdaptiveHeight contentClassName="limo-form-content">{children}</AdaptiveHeight>
    </BaseForm>
  )
}) as <Values extends FormValues = FormValues>(
  props: FormProps<Values> & RefAttributes<HTMLFormElement>,
) => ReactElement

export interface FieldsetProps extends ComponentPropsWithoutRef<"fieldset"> {
  legend: ReactNode
}

export const Fieldset = forwardRef<HTMLFieldSetElement, FieldsetProps>(function Fieldset(
  { className, legend, children, ...props },
  ref,
) {
  return (
    <fieldset {...props} className={clsx("limo-fieldset", className)} ref={ref}>
      <legend>{legend}</legend>
      {children}
    </fieldset>
  )
})

export interface InputGroupProps extends ComponentPropsWithoutRef<"div"> {
  leading?: ReactNode
  trailing?: ReactNode
}

export const InputGroup = forwardRef<HTMLDivElement, InputGroupProps>(function InputGroup(
  { className, leading, trailing, children, ...props },
  ref,
) {
  return (
    <div {...props} className={clsx("limo-input-group", className)} ref={ref}>
      {leading != null && <span className="limo-input-group-leading">{leading}</span>}
      {children}
      {trailing != null && <span className="limo-input-group-trailing">{trailing}</span>}
    </div>
  )
})

export interface CheckboxGroupProps extends Omit<FieldsetProps, "children"> {
  options: readonly ChoiceOption[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (value: string[]) => void
}

export const CheckboxGroup = forwardRef<HTMLFieldSetElement, CheckboxGroupProps>(function CheckboxGroup(
  { options, value, defaultValue, onValueChange, disabled, name, ...props },
  ref,
) {
  const controlled = useMemo(() => value && [...value], [value])
  return (
    <Fieldset {...props} disabled={disabled} ref={ref}>
      <AdaptiveHeight>
        <BaseCheckboxGroup
          role={undefined}
          className="limo-checkbox-group"
          value={controlled}
          defaultValue={defaultValue && [...defaultValue]}
          onValueChange={(selected) => onValueChange?.(selected)}
          disabled={disabled}
        >
          {options.map((option) => (
            <Checkbox key={option.value} {...option} name={name} />
          ))}
        </BaseCheckboxGroup>
      </AdaptiveHeight>
    </Fieldset>
  )
})

export interface RepeatingFieldItem {
  id: string
}

export interface RepeatingFieldsProps<Item extends RepeatingFieldItem> extends Omit<
  FieldsetProps,
  "children"
> {
  items: readonly Item[]
  createItem: () => Item
  onItemsChange: (items: Item[]) => void
  renderItem: (item: Item, index: number) => ReactNode
  minItems?: number
  maxItems?: number
  addLabel?: ReactNode
  removeLabel?: (item: Item, index: number) => string
  /** Enable grip, keyboard and tap reordering. Commit the new sequence through onItemsChange. */
  reorderable?: boolean
  reorderLabel?: (item: Item, index: number) => string
}

const orderMessages = {
  en: {
    label: (i: number) => "Reorder item " + (i + 1),
    hint: "Drag or press to reorder. Use the arrow keys, Enter to confirm, Escape to cancel.",
    up: "Move up",
    down: "Move down",
    commit: "Confirm order",
    cancel: "Cancel reorder",
    position: (i: number, n: number) => i + 1 + " of " + n,
    moved: "Moved to ",
    cancelled: "Reorder cancelled.",
    added: "Added item ",
    removed: "Removed item ",
  },
  "zh-CN": {
    label: (i: number) => "调整项目 " + (i + 1) + " 的顺序",
    hint: "拖动或按下以排序。使用方向键移动，回车确认，Esc 取消。",
    up: "上移",
    down: "下移",
    commit: "确认排序",
    cancel: "取消排序",
    position: (i: number, n: number) => "第 " + (i + 1) + " 项，共 " + n + " 项",
    moved: "已移至",
    cancelled: "已取消排序。",
    added: "已添加项目 ",
    removed: "已移除项目 ",
  },
} satisfies Record<LimoLocale, Record<string, string | ((i: number, n: number) => string)>>

interface OrderPreview {
  ids: string[]
  from: number
  to: number
  grip: HTMLButtonElement
}

function arranged<Item>(items: readonly Item[], { from, to }: OrderPreview) {
  const rest = items.filter((_, i) => i !== from)
  return [...rest.slice(0, to), items[from], ...rest.slice(to)]
}

function useRepeatOrder<Item extends RepeatingFieldItem>(
  items: readonly Item[],
  enabled: boolean,
  change: (items: Item[]) => void,
  locale: LimoLocale,
) {
  const copy = orderMessages[locale]
  const [preview, setPreview] = useState<OrderPreview | null>(null)
  const [announcement, announce] = useState("")
  const pointer = useRef<{
    id: number
    startY: number
    centers: number[]
    order: OrderPreview
    moved: boolean
  } | null>(null)
  const requested = useRef<OrderPreview | null>(null)
  const hint = useId()
  const available = enabled && items.length > 1
  const valid = (order: OrderPreview) =>
    available && order.ids.length === items.length && order.ids.every((id, i) => id === items[i].id)
  const active = preview && valid(preview) ? preview : null
  const shown = active && active.from !== active.to ? arranged(items, active) : items

  useEffect(() => {
    if (preview && !active) setPreview(null)
    if (pointer.current && !valid(pointer.current.order)) pointer.current = null
    const pending = requested.current
    if (!pending || valid(pending)) return
    requested.current = null
    if (available && items[pending.to]?.id === pending.ids[pending.from]) {
      announce(copy.moved + copy.position(pending.to, items.length))
    }
  }, [items, available, active, preview, copy])

  function start(grip: HTMLButtonElement, index: number) {
    return { grip, ids: items.map((item) => item.id), from: index, to: index }
  }

  function close(order: OrderPreview, commit: boolean, focus = true) {
    pointer.current = null
    setPreview(null)
    if (focus) order.grip.focus({ preventScroll: true })
    if (!commit || order.from === order.to) {
      announce(copy.cancelled)
      return
    }
    if (!valid(order)) return
    // Never announce an optimistic result. The owner may reject or delay the change.
    requested.current = order
    change(arranged(items, order))
  }

  function step(index: number) {
    if (!active) return
    // An arrow can become disabled at a boundary. Return to the moving grip
    // before committing the preview so Escape still belongs to this fieldset.
    active.grip.focus({ preventScroll: true })
    setPreview({ ...active, to: Math.max(0, Math.min(index, items.length - 1)) })
  }

  function handle(index: number) {
    return {
      "aria-pressed": active?.to === index,
      "aria-describedby": hint,
      disabled: !available || Boolean(active && active.to !== index),
      onClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
        if (active) close(active, true)
        else {
          requested.current = null
          announce("")
          setPreview(start(event.currentTarget, index))
        }
      },
      onKeyDown: (event: ReactKeyboardEvent<HTMLButtonElement>) => {
        if (!active) return
        const destinations: Record<string, number> = {
          ArrowUp: index - 1,
          ArrowDown: index + 1,
          Home: 0,
          End: items.length - 1,
        }
        if (Object.hasOwn(destinations, event.key)) {
          event.preventDefault()
          step(destinations[event.key])
        }
      },
      onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0 || !event.isPrimary || active) return
        const grip = event.currentTarget
        grip.setPointerCapture(event.pointerId)
        const list = grip.closest("ol")!
        const centers = Array.from(list.children, (row) => {
          const rect = row.getBoundingClientRect()
          return rect.top + rect.height / 2
        })
        pointer.current = {
          id: event.pointerId,
          startY: event.clientY,
          centers,
          order: start(grip, index),
          moved: false,
        }
      },
    }
  }

  function move(event: ReactPointerEvent<HTMLOListElement>) {
    const drag = pointer.current
    if (!drag || drag.id !== event.pointerId || !valid(drag.order)) return
    if (!event.buttons) return end(event, false)
    if (!drag.moved) {
      if (Math.abs(event.clientY - drag.startY) < 4) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.order.grip.focus({ preventScroll: true })
      drag.moved = true
      announce("")
      requested.current = null
    }
    const y = event.clientY
    const to = drag.centers.reduce(
      (best, center, i) => (Math.abs(y - center) < Math.abs(y - drag.centers[best]) ? i : best),
      drag.order.from,
    )
    if (to === drag.order.to && active) return
    drag.order = { ...drag.order, to }
    setPreview(drag.order)
  }

  function end(event: ReactPointerEvent<HTMLOListElement>, commit: boolean) {
    const drag = pointer.current
    if (!drag || drag.id !== event.pointerId) return
    pointer.current = null
    if (drag.moved) close(drag.order, commit)
  }

  const listProps = {
    onPointerMove: move,
    onPointerUp: (e: ReactPointerEvent<HTMLOListElement>) => end(e, true),
    onPointerCancel: (e: ReactPointerEvent<HTMLOListElement>) => end(e, false),
    onLostPointerCapture: (e: ReactPointerEvent<HTMLOListElement>) => {
      if (e.target === e.currentTarget) end(e, false)
    },
  }

  const tools = active && (
    <div className="limo-repeat-tools" data-limo-order-tools="">
      <span>{copy.position(active.to, items.length)}</span>
      <div className="limo-repeat-steps">
        <Button
          iconOnly
          size="sm"
          variant="ghost"
          aria-label={copy.up}
          disabled={active.to === 0}
          onClick={() => step(active.to - 1)}
        >
          <ArrowUp size={15} aria-hidden />
        </Button>
        <Button
          iconOnly
          size="sm"
          variant="ghost"
          aria-label={copy.down}
          disabled={active.to === items.length - 1}
          onClick={() => step(active.to + 1)}
        >
          <ArrowDown size={15} aria-hidden />
        </Button>
        <Button
          iconOnly
          size="sm"
          variant="ghost"
          aria-label={copy.cancel}
          onClick={() => close(active, false)}
        >
          <X size={15} aria-hidden />
        </Button>
        <Button iconOnly size="sm" aria-label={copy.commit} onClick={() => close(active, true)}>
          <Check size={15} aria-hidden />
        </Button>
      </div>
    </div>
  )
  const feedback = (
    <>
      <span id={hint} className="limo-visually-hidden">
        {copy.hint}
      </span>
      <span className="limo-visually-hidden" role="status" aria-atomic="true">
        {active ? copy.position(active.to, items.length) : announcement}
      </span>
    </>
  )
  return { active, shown, copy, handle, listProps, close, tools, feedback, announce }
}

export function RepeatingFields<Item extends RepeatingFieldItem>({
  items,
  createItem,
  onItemsChange,
  renderItem,
  minItems = 0,
  maxItems = Infinity,
  addLabel,
  removeLabel,
  reorderable = false,
  reorderLabel,
  disabled,
  ...props
}: RepeatingFieldsProps<Item>) {
  const { locale } = useLimoLocale()
  const copy = formMessages[locale]
  const order = useRepeatOrder(items, reorderable && !disabled, onItemsChange, locale)
  const listRef = useRef<HTMLDivElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const nextFocus = useRef<{ add: string } | { remove: number } | null>(null)

  useEffect(() => {
    const request = nextFocus.current
    if (!request || !listRef.current) return
    nextFocus.current = null
    const rows = Array.from(
      listRef.current.querySelectorAll<HTMLLIElement>(
        ":scope > .limo-repeating-fields > [data-limo-repeat-row]",
      ),
    )
    if ("add" in request) {
      const row = rows.find((element) => element.dataset.limoRepeatRow === request.add)
      const target = row?.querySelector<HTMLElement>(
        'input:not([type="hidden"], :disabled, [tabindex="-1"]), textarea:not(:disabled), select:not(:disabled)',
      )
      if (row) {
        const next = target ?? row
        next.focus()
        order.announce(order.copy.added + rows.length)
      }
    } else {
      const row = rows[Math.min(request.remove, rows.length - 1)]
      const target = row?.querySelector<HTMLButtonElement>("[data-limo-remove]:not(:disabled)")
      const fallback = addRef.current?.disabled ? row : addRef.current
      const next = target ?? fallback
      next?.focus()
      order.announce(order.copy.removed + (request.remove + 1))
    }
  }, [items])

  function add() {
    const item = createItem()
    if (items.some(({ id }) => id === item.id)) return
    nextFocus.current = { add: item.id }
    onItemsChange([...items, item])
  }

  function remove(item: Item, index: number) {
    nextFocus.current = { remove: index }
    onItemsChange(items.filter(({ id }) => id !== item.id))
  }

  const rows = order.shown.map((item, index) => {
    const label = removeLabel ? removeLabel(item, index) : copy.removeItem(index)
    return (
      <li
        key={item.id}
        data-limo-repeat-row={item.id}
        data-moving={order.active?.to === index || undefined}
        tabIndex={-1}
      >
        {reorderable && (
          <Button
            {...order.handle(index)}
            className="limo-repeat-grip"
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={reorderLabel ? reorderLabel(item, index) : order.copy.label(index)}
          >
            <GripVertical size={16} aria-hidden />
          </Button>
        )}
        <div>{renderItem(item, index)}</div>
        <Button
          variant="ghost"
          size="sm"
          iconOnly={reorderable}
          aria-label={label}
          data-limo-remove=""
          disabled={disabled || items.length <= minItems || !!order.active}
          onClick={() => remove(item, index)}
        >
          {reorderable ? <Trash2 size={15} aria-hidden /> : copy.remove}
        </Button>
      </li>
    )
  })

  return (
    <Fieldset
      {...props}
      disabled={disabled}
      data-reorderable={reorderable || undefined}
      onKeyDown={(event) => {
        props.onKeyDown?.(event)
        if (event.key === "Escape" && order.active && !event.defaultPrevented) {
          event.preventDefault()
          event.stopPropagation()
          order.close(order.active, false)
        }
      }}
      onBlur={(event) => {
        props.onBlur?.(event)
        if (order.active && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          order.close(order.active, false, false)
        }
      }}
    >
      <AdaptiveHeight className="limo-repeat-slot">
        <div ref={listRef}>
          <ReorderList
            items={order.shown}
            motion={reorderable}
            className="limo-repeating-fields"
            data-grips={reorderable || undefined}
            {...(reorderable ? order.listProps : {})}
          >
            {rows}
          </ReorderList>
        </div>
      </AdaptiveHeight>
      {reorderable && order.feedback}
      <AdaptiveHeight>
        {order.tools ?? (
          <Button
            variant="secondary"
            size="sm"
            ref={addRef}
            disabled={disabled || items.length >= maxItems}
            onClick={add}
          >
            {addLabel === undefined ? copy.add : addLabel}
          </Button>
        )}
      </AdaptiveHeight>
    </Fieldset>
  )
}

export interface ErrorSummaryIssue {
  fieldId: string
  message: string
}

export interface ErrorSummaryProps extends Omit<ComponentPropsWithoutRef<"section">, "children"> {
  issues: readonly ErrorSummaryIssue[]
  heading?: ReactNode
  focusOnShow?: boolean
}

export function ErrorSummary({
  issues,
  heading,
  focusOnShow = false,
  className,
  ...props
}: ErrorSummaryProps) {
  const { locale } = useLimoLocale()
  const headingId = useId()
  const ref = useRef<HTMLElement>(null)
  const hasIssues = issues.length > 0
  useEffect(() => {
    if (hasIssues && focusOnShow) ref.current?.focus()
  }, [focusOnShow, hasIssues])

  return (
    <AdaptiveHeight className="limo-error-slot">
      {hasIssues && (
        <section
          {...props}
          ref={ref}
          className={clsx("limo-error-summary", className)}
          aria-labelledby={headingId}
          tabIndex={-1}
        >
          <strong id={headingId}>{heading === undefined ? formMessages[locale].heading : heading}</strong>
          <ul>
            {issues.map(({ fieldId, message }, index) => (
              <li key={index}>
                <a
                  href={"#" + encodeURIComponent(fieldId)}
                  onClick={(event) => {
                    const target = event.currentTarget.ownerDocument.getElementById(fieldId)
                    if (!target) return
                    event.preventDefault()
                    target.focus()
                  }}
                >
                  {message}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </AdaptiveHeight>
  )
}
