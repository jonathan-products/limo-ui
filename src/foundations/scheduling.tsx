"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { clsx } from "clsx"
import { CalendarDays } from "lucide-react"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { Button } from "../controls/actions.js"
import { Input, type InputProps } from "../controls/fields.js"
import { Popover } from "../overlays/anchored.js"
import { Calendar, type CalendarProps } from "../workflows/Calendar.js"
import { Combobox, type ComboboxProps } from "./selection.js"

const en = { clear: "Clear selection", choose: "Choose a date", separator: ", " }
const copy = {
  en,
  "zh-CN": { clear: "清除选择", choose: "选择日期", separator: "，" },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

type CalendarSettings = Omit<CalendarProps, "value" | "defaultValue" | "onValueChange" | "className">

interface DateControlProps extends CalendarSettings {
  label: string
  placeholder?: string
  clearLabel?: string
  className?: string
  isDisabled?: boolean
}

export interface DatePickerProps extends DateControlProps {
  value?: Date | null
  defaultValue?: Date
  onValueChange?: (value: Date | undefined) => void
  name?: string
}

function DateControl({
  label,
  text,
  placeholder,
  clearLabel,
  isDisabled,
  className,
  children,
  onClear,
  closeState,
}: {
  label: string
  text: string | undefined
  placeholder: string
  clearLabel?: string
  isDisabled?: boolean
  className?: string
  children: ReactNode
  onClear: () => void
  closeState: [boolean, (open: boolean) => void]
}) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = closeState
  useEffect(() => {
    if (isDisabled) setOpen(false)
  }, [isDisabled, setOpen])
  return (
    <div className={clsx("limo-selection-field", className)}>
      <span className="limo-field-label" aria-hidden="true">
        {label}
      </span>
      <Popover
        trigger={
          <Button
            ref={trigger}
            variant="secondary"
            className="limo-date-trigger"
            disabled={isDisabled}
            aria-label={label + m.separator + (text ?? placeholder)}
          >
            <CalendarDays size={16} aria-hidden="true" />
            <span>{text ?? placeholder}</span>
          </Button>
        }
        title={label}
        open={open && !isDisabled}
        onOpenChange={setOpen}
        finalFocus={trigger}
        className="limo-date-popup"
      >
        {children}
        {text && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              onClear()
              setOpen(false)
            }}
          >
            {clearLabel ?? m.clear}
          </Button>
        )}
      </Popover>
    </div>
  )
}

function usableDate(date: Date | null | undefined): Date | undefined {
  return date && Number.isFinite(date.getTime()) ? date : undefined
}

function localDateValue(date: Date | undefined) {
  if (!date) return ""
  return [
    String(date.getFullYear()).padStart(4, "0"),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}

export function DatePicker({
  label,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  name,
  className,
  isDisabled,
  clearLabel,
  ...calendar
}: DatePickerProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const [local, setLocal] = useState(defaultValue)
  const closeState = useState(false)
  const selected = usableDate(value === undefined ? local : value)
  const format = new Intl.DateTimeFormat(
    calendar.locale?.code ?? (locale === "zh-CN" ? "zh-CN" : undefined),
    { dateStyle: "medium" },
  )
  function select(date: Date | undefined) {
    if (isDisabled) return
    if (value === undefined) setLocal(date)
    onValueChange?.(date)
    closeState[1](false)
  }
  return (
    <>
      <DateControl
        label={label}
        text={selected && format.format(selected)}
        placeholder={placeholder ?? m.choose}
        clearLabel={clearLabel}
        isDisabled={isDisabled}
        className={className}
        onClear={() => select(undefined)}
        closeState={closeState}
      >
        <Calendar {...calendar} value={selected ?? null} onValueChange={select} />
      </DateControl>
      {name && <input type="hidden" name={name} value={localDateValue(selected)} disabled={isDisabled} />}
    </>
  )
}

export interface TimePickerProps extends Omit<InputProps, "type" | "value" | "defaultValue"> {
  label: ReactNode
  value?: string
  defaultValue?: string
}

export function TimePicker({ label, id, className, onValueChange, ...props }: TimePickerProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  return (
    <div className="limo-selection-field">
      <label htmlFor={inputId} className="limo-field-label">
        {label}
      </label>
      <Input
        {...props}
        type="time"
        className={className}
        id={inputId}
        onValueChange={(next) => onValueChange?.(next)}
      />
    </div>
  )
}

export interface TimeZonePickerProps extends Omit<ComboboxProps, "options"> {
  zones?: readonly string[]
  formatZone?: (zone: string) => string
}

function supportedZones() {
  return [
    "UTC",
    ...(Intl.supportedValuesOf?.("timeZone") ?? [
      "America/New_York",
      "Europe/London",
      "Asia/Shanghai",
      "Pacific/Auckland",
    ]),
  ]
}

function defaultZoneLabel(zone: string) {
  return zone.replaceAll("_", " ")
}

export function TimeZonePicker({ zones, formatZone = defaultZoneLabel, ...props }: TimeZonePickerProps) {
  return (
    <Combobox
      {...props}
      options={[...new Set(zones ?? supportedZones())].map((zone) => ({
        value: zone,
        label: formatZone(zone),
      }))}
    />
  )
}
