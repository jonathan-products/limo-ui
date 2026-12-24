"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { NumberField as BaseNumberField } from "@base-ui/react/number-field"
import { Slider as BaseSlider } from "@base-ui/react/slider"
import { clsx } from "clsx"
import { Eye, EyeOff, Minus, Plus, Search, X } from "lucide-react"
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useRef,
  useState,
  type AriaAttributes,
  type ReactNode,
} from "react"
import { Button, type ControlSize } from "../controls/actions.js"
import { Field, Input, type InputProps } from "../controls/fields.js"
import { useFormReset } from "./form-reset.js"

const inputMessages = {
  en: {
    clear: "Clear search",
    decrease: "Decrease value",
    increase: "Increase value",
    add: "Add tag",
    remove: (tag: string) => "Remove " + tag,
    min: "Minimum value",
    max: "Maximum value",
  },
  "zh-CN": {
    clear: "清除搜索",
    decrease: "减小数值",
    increase: "增大数值",
    add: "添加标签",
    remove: (tag: string) => "移除 " + tag,
    min: "最小值",
    max: "最大值",
  },
} satisfies Record<
  LimoLocale,
  {
    clear: string
    decrease: string
    increase: string
    add: string
    remove: (tag: string) => string
    min: string
    max: string
  }
>

export interface SearchFieldProps extends Omit<InputProps, "type" | "value" | "defaultValue"> {
  value?: string
  defaultValue?: string
  clearLabel?: string
}

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  {
    clearLabel,
    value,
    defaultValue = "",
    onValueChange,
    onKeyDown,
    disabled,
    readOnly,
    className,
    size = "md",
    form,
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const copy = inputMessages[locale]
  const [local, setLocal] = useState(defaultValue)
  const query = value ?? local
  const inputRef = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => inputRef.current!, [])
  useFormReset(
    inputRef,
    form,
    useCallback(() => setLocal(defaultValue), [defaultValue]),
  )

  function update(next: string) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }

  const showButton = Boolean(query && !disabled && !readOnly)
  return (
    <span
      className="limo-adorned-input"
      data-leading=""
      data-trailing={showButton ? "" : undefined}
      data-size={size}
    >
      <Search className="limo-input-decoration" size={15} aria-hidden="true" />
      <Input
        {...props}
        type="search"
        className={clsx("limo-search-input", className)}
        size={size}
        form={form}
        disabled={disabled}
        readOnly={readOnly}
        ref={inputRef}
        value={query}
        onValueChange={update}
        onKeyDown={(event) => {
          onKeyDown?.(event)
          if (
            event.key === "Escape" &&
            showButton &&
            !event.defaultPrevented &&
            !event.nativeEvent.isComposing
          ) {
            event.preventDefault()
            update("")
          }
        }}
      />
      {showButton && (
        <Button
          iconOnly
          variant="ghost"
          size="sm"
          aria-label={clearLabel ?? copy.clear}
          className="limo-input-action"
          onClick={() => {
            if (inputRef.current?.disabled) return
            update("")
            inputRef.current?.focus()
          }}
        >
          <X size={15} aria-hidden="true" />
        </Button>
      )}
    </span>
  )
})

const passwordVisibility = { en: "Show password", "zh-CN": "显示密码" } satisfies Record<LimoLocale, string>

export interface PasswordFieldProps extends Omit<InputProps, "type"> {
  visibilityLabel?: string
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(function PasswordField(
  { visibilityLabel, size = "md", autoComplete = "current-password", disabled, ...props },
  ref,
) {
  const { locale } = useLimoLocale()
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <span className="limo-adorned-input" data-trailing="" data-size={size}>
      <Input
        {...props}
        size={size}
        ref={ref}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        disabled={disabled}
      />
      <Button
        iconOnly
        variant="ghost"
        size="sm"
        className="limo-input-action"
        aria-label={visibilityLabel ?? passwordVisibility[locale]}
        aria-pressed={visible}
        disabled={disabled}
        onClick={() => setVisible((previous) => !previous)}
      >
        <Icon size={16} aria-hidden="true" />
      </Button>
    </span>
  )
})

export type PhoneFieldProps = Omit<InputProps, "type">

export const PhoneField = forwardRef<HTMLInputElement, PhoneFieldProps>(function PhoneField(
  { inputMode = "tel", autoComplete = "tel", ...props },
  ref,
) {
  return <Input {...props} ref={ref} type="tel" inputMode={inputMode} autoComplete={autoComplete} />
})

export interface NumberFieldProps
  extends
    Omit<
      BaseNumberField.Root.Props,
      keyof AriaAttributes | "className" | "render" | "children" | "inputRef"
    >,
    AriaAttributes {
  className?: string
  size?: ControlSize
  placeholder?: string
  showSteppers?: boolean
  decrementLabel?: string
  incrementLabel?: string
  inputProps?: Pick<InputProps, "autoComplete" | "inputMode" | "onBlur" | "onFocus" | "onKeyDown">
}

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(
  {
    className,
    placeholder,
    inputProps,
    size = "md",
    showSteppers = true,
    decrementLabel,
    incrementLabel,
    "aria-label": label,
    "aria-labelledby": labelledBy,
    "aria-describedby": describedBy,
    "aria-invalid": invalid,
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const copy = inputMessages[locale]
  return (
    <BaseNumberField.Root {...props} className={clsx("limo-number-field", className)}>
      <BaseNumberField.Group className="limo-number-group">
        {showSteppers && (
          <BaseNumberField.Decrement
            className="limo-button"
            data-variant="secondary"
            data-size={size}
            data-icon-only=""
            aria-label={decrementLabel ?? copy.decrease}
          >
            <Minus size={15} aria-hidden="true" />
          </BaseNumberField.Decrement>
        )}
        <BaseNumberField.Input
          {...inputProps}
          ref={ref}
          placeholder={placeholder}
          aria-label={label}
          aria-labelledby={labelledBy}
          aria-describedby={describedBy}
          aria-invalid={invalid}
          className="limo-input"
          data-size={size}
        />
        {showSteppers && (
          <BaseNumberField.Increment
            className="limo-button"
            data-variant="secondary"
            data-size={size}
            data-icon-only=""
            aria-label={incrementLabel ?? copy.increase}
          >
            <Plus size={15} aria-hidden="true" />
          </BaseNumberField.Increment>
        )}
      </BaseNumberField.Group>
    </BaseNumberField.Root>
  )
})

export interface CurrencyFieldProps extends Omit<NumberFieldProps, "format"> {
  currency: string
  format?: Omit<Intl.NumberFormatOptions, "currency" | "style">
}

export const CurrencyField = forwardRef<HTMLInputElement, CurrencyFieldProps>(function CurrencyField(
  { currency, format, step = "any", showSteppers = false, ...props },
  ref,
) {
  return (
    <NumberField
      {...props}
      ref={ref}
      step={step}
      showSteppers={showSteppers}
      format={{ ...format, style: "currency", currency }}
    />
  )
})

export interface TagInputProps extends Omit<
  InputProps,
  "type" | "value" | "defaultValue" | "onValueChange" | "required"
> {
  label: ReactNode
  value?: readonly string[]
  defaultValue?: readonly string[]
  onValueChange?: (tags: string[]) => void
  maxTags?: number
  addLabel?: string
  removeLabel?: (tag: string) => string
}

const noTags: readonly string[] = []

export const TagInput = forwardRef<HTMLInputElement, TagInputProps>(function TagInput(
  {
    label,
    name,
    form,
    value,
    defaultValue = noTags,
    onValueChange,
    maxTags = Infinity,
    addLabel,
    removeLabel,
    disabled,
    readOnly,
    onKeyDown,
    className,
    size = "md",
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const copy = inputMessages[locale]
  const [local, setLocal] = useState(defaultValue)
  const [draft, setDraft] = useState("")
  const tags = value ?? local
  const inputRef = useRef<HTMLInputElement>(null)
  useImperativeHandle(ref, () => inputRef.current!, [])
  useFormReset(
    inputRef,
    form,
    useCallback(() => {
      setLocal(defaultValue)
      setDraft("")
    }, [defaultValue]),
  )

  const candidate = draft.trim()
  const editable = !disabled && !readOnly
  const canAdd = editable && Boolean(candidate) && tags.length < maxTags && !tags.includes(candidate)

  function update(next: string[]) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }

  function add() {
    if (!canAdd) return
    update([...tags, candidate])
    setDraft("")
    inputRef.current?.focus()
  }

  function remove(index: number) {
    update(tags.filter((_, position) => index !== position))
    inputRef.current?.focus()
  }

  return (
    <Field label={label} disabled={disabled} className={className}>
      {tags.length > 0 && (
        <ul className="limo-tag-list">
          {tags.map((tag, index) => (
            <li key={tag + "-" + index}>
              <span>{tag}</span>
              {editable && (
                <Button
                  iconOnly
                  size="sm"
                  variant="ghost"
                  aria-label={(removeLabel ?? copy.remove)(tag)}
                  onClick={() => remove(index)}
                >
                  <X size={14} aria-hidden="true" />
                </Button>
              )}
              {name && <input type="hidden" name={name} form={form} value={tag} disabled={disabled} />}
            </li>
          ))}
        </ul>
      )}
      <div className="limo-tag-entry">
        <Input
          {...props}
          ref={inputRef}
          size={size}
          form={form}
          value={draft}
          readOnly={readOnly}
          onValueChange={setDraft}
          onKeyDown={(event) => {
            onKeyDown?.(event)
            if (event.defaultPrevented || event.nativeEvent.isComposing || !editable) return
            if (event.key === "Enter" && candidate) {
              event.preventDefault()
              add()
            } else if (event.key === "Backspace" && !draft && tags.length && !event.repeat) {
              remove(tags.length - 1)
            }
          }}
        />
        <Button variant="secondary" size={size} disabled={!canAdd} onClick={add}>
          {addLabel ?? copy.add}
        </Button>
      </div>
    </Field>
  )
})

export type RangeSliderValue = readonly [number, number]

export interface RangeSliderProps extends Omit<
  BaseSlider.Root.Props<RangeSliderValue>,
  "className" | "children" | "render" | "orientation"
> {
  label?: ReactNode
  lowerLabel?: string
  upperLabel?: string
  showValue?: boolean
  className?: string
}

export const RangeSlider = forwardRef<HTMLDivElement, RangeSliderProps>(function RangeSlider(
  {
    label,
    lowerLabel,
    upperLabel,
    showValue = true,
    className,
    min = 0,
    max = 100,
    defaultValue,
    thumbCollisionBehavior = "none",
    ...props
  },
  ref,
) {
  const { locale } = useLimoLocale()
  const copy = inputMessages[locale]
  const initialRange = useRef<RangeSliderValue>([min, max])
  return (
    <BaseSlider.Root<RangeSliderValue>
      {...props}
      min={min}
      max={max}
      defaultValue={defaultValue ?? initialRange.current}
      thumbCollisionBehavior={thumbCollisionBehavior}
      ref={ref}
      className={clsx("limo-slider", className)}
    >
      {(label != null || showValue) && (
        <div className="limo-range-label">
          {label != null && <BaseSlider.Label>{label}</BaseSlider.Label>}
          {showValue && (
            <BaseSlider.Value aria-live="off">{(values) => values.join(" – ")}</BaseSlider.Value>
          )}
        </div>
      )}
      <BaseSlider.Control className="limo-slider-control">
        <BaseSlider.Track className="limo-slider-track">
          <BaseSlider.Indicator className="limo-slider-indicator" />
          <BaseSlider.Thumb index={0} aria-label={lowerLabel ?? copy.min} className="limo-slider-thumb" />
          <BaseSlider.Thumb index={1} aria-label={upperLabel ?? copy.max} className="limo-slider-thumb" />
        </BaseSlider.Track>
      </BaseSlider.Control>
    </BaseSlider.Root>
  )
})
