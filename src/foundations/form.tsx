"use client"

import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group"
import { Form as BaseForm } from "@base-ui/react/form"
import { clsx } from "clsx"
import {
  forwardRef,
  useEffect,
  useId,
  useMemo,
  useRef,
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
  disabled,
  ...props
}: RepeatingFieldsProps<Item>) {
  const { locale } = useLimoLocale()
  const copy = formMessages[locale]
  const listRef = useRef<HTMLUListElement>(null)
  const addRef = useRef<HTMLButtonElement>(null)
  const nextFocus = useRef<{ add: string } | { remove: number } | null>(null)

  useEffect(() => {
    const request = nextFocus.current
    if (!request || !listRef.current) return
    nextFocus.current = null
    const rows = Array.from(listRef.current.querySelectorAll<HTMLLIElement>("[data-limo-repeat-row]"))
    if ("add" in request) {
      const row = rows.find((element) => element.dataset.limoRepeatRow === request.add)
      const target = row?.querySelector<HTMLElement>(
        'input:not([type="hidden"], :disabled, [tabindex="-1"]), textarea:not(:disabled), select:not(:disabled)',
      )
      if (row) (target ?? row).focus()
    } else {
      const row = rows[Math.min(request.remove, rows.length - 1)]
      const target = row?.querySelector<HTMLButtonElement>("[data-limo-remove]:not(:disabled)")
      const fallback = addRef.current?.disabled ? row : addRef.current
      const next = target ?? fallback
      next?.focus()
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

  return (
    <Fieldset {...props} disabled={disabled}>
      <AdaptiveHeight className="limo-repeat-slot">
        <ul className="limo-repeating-fields" ref={listRef}>
          {items.map((item, index) => {
            const label = removeLabel ? removeLabel(item, index) : copy.removeItem(index)
            return (
              <li key={item.id} data-limo-repeat-row={item.id} tabIndex={-1}>
                <div>{renderItem(item, index)}</div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={label}
                  data-limo-remove=""
                  disabled={disabled || items.length <= minItems}
                  onClick={() => remove(item, index)}
                >
                  {copy.remove}
                </Button>
              </li>
            )
          })}
        </ul>
      </AdaptiveHeight>
      <Button
        variant="secondary"
        size="sm"
        ref={addRef}
        disabled={disabled || items.length >= maxItems}
        onClick={add}
      >
        {addLabel === undefined ? copy.add : addLabel}
      </Button>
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
