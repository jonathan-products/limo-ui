"use client"

import { clsx } from "clsx"
import { Smile, Star, X } from "lucide-react"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Popover } from "../overlays/anchored.js"

export interface ColorSwatch {
  value: string
  label: string
}

export interface ColorPickerProps {
  label: ReactNode
  colors?: readonly ColorSwatch[]
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  name?: string
  disabled?: boolean
  className?: string
}

function hexColor(input: string | undefined) {
  if (input && /^#[0-9a-f]{6}$/i.test(input)) return input.toLowerCase()
  if (input && /^#[0-9a-f]{3}$/i.test(input))
    return (
      "#" +
      [...input.slice(1)]
        .map((digit) => digit.repeat(2))
        .join("")
        .toLowerCase()
    )
  return undefined
}

export function ColorPicker({
  label,
  colors = [],
  value,
  defaultValue,
  onValueChange,
  name,
  disabled,
  className,
}: ColorPickerProps) {
  const id = useId()
  const [local, setLocal] = useState(() => hexColor(defaultValue) ?? "#000000")
  const color = value === undefined ? local : (hexColor(value) ?? "#000000")
  function select(next: string) {
    if (next === color) return
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  return (
    <div className={clsx("limo-selection-field", className)}>
      <label htmlFor={id} className="limo-field-label">
        {label}
      </label>
      <span className="limo-color-value">
        <input
          id={id}
          className="limo-color-input"
          type="color"
          name={name}
          value={color}
          disabled={disabled}
          onChange={(event) => select(event.currentTarget.value)}
        />
        <code>{color}</code>
      </span>
      <div className="limo-color-swatches">
        {colors.map((swatch) => {
          const hex = hexColor(swatch.value)
          return (
            hex && (
              <button
                key={swatch.value}
                type="button"
                aria-label={swatch.label}
                aria-pressed={color === hex}
                className="limo-color-swatch"
                disabled={disabled}
                onClick={() => select(hex)}
              >
                <span style={{ backgroundColor: hex }} />
              </button>
            )
          )
        })}
      </div>
    </div>
  )
}

export interface RatingProps {
  label: ReactNode
  max?: number
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  formatOption?: (value: number, max: number) => string
  name?: string
  disabled?: boolean
  required?: boolean
  className?: string
}

const ratingLabel = (value: number, max: number) => value + " of " + max

export function Rating({
  label,
  max = 5,
  value,
  defaultValue = 0,
  onValueChange,
  formatOption = ratingLabel,
  name,
  disabled,
  required,
  className,
}: RatingProps) {
  const id = useId()
  const [local, setLocal] = useState(defaultValue)
  const current = value ?? local
  const count = Number.isFinite(max) ? Math.min(20, Math.max(1, Math.floor(max))) : 5
  return (
    <fieldset
      className={clsx("limo-selection-field limo-selection-fieldset", className)}
      disabled={disabled}
    >
      <legend className="limo-field-label">{label}</legend>
      <div className="limo-rating">
        {Array.from({ length: count }, (_, index) => {
          const score = index + 1
          return (
            <label key={score} className="limo-rating-option" data-filled={score <= current || undefined}>
              <input
                className="limo-selection-hidden"
                type="radio"
                name={name ?? id}
                required={required}
                value={score}
                aria-label={formatOption(score, count)}
                checked={score === current}
                onChange={() => {
                  if (value === undefined) setLocal(score)
                  onValueChange?.(score)
                }}
              />
              <Star aria-hidden="true" size={19} />
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

export interface EmojiOption {
  glyph: string
  label: string
  keywords?: readonly string[]
}

const defaultEmoji: readonly EmojiOption[] = [
  { glyph: "😀", label: "Grinning face", keywords: ["happy", "smile"] },
  { glyph: "🤔", label: "Thinking face", keywords: ["hmm", "question"] },
  { glyph: "💙", label: "Blue heart", keywords: ["love"] },
  { glyph: "👍", label: "Thumbs up", keywords: ["agree", "like"] },
  { glyph: "🙌", label: "Raised hands", keywords: ["thanks", "celebrate"] },
  { glyph: "🎉", label: "Party popper" },
  { glyph: "👏", label: "Clapping hands", keywords: ["applause", "bravo"] },
  { glyph: "✨", label: "Sparkles", keywords: ["stars", "magic"] },
  { glyph: "👀", label: "Eyes", keywords: ["look", "watch"] },
  { glyph: "🚀", label: "Rocket", keywords: ["launch", "ship"] },
  { glyph: "✅", label: "Check mark", keywords: ["done", "yes"] },
  { glyph: "💡", label: "Light bulb", keywords: ["idea", "insight"] },
]

export interface EmojiPickerProps {
  label?: string
  emoji?: readonly EmojiOption[]
  searchLabel?: string
  emptyMessage?: ReactNode
  onSelect: (emoji: EmojiOption) => void
  disabled?: boolean
  className?: string
}

export function EmojiPicker({
  label = "Choose emoji",
  emoji = defaultEmoji,
  searchLabel = "Search emoji",
  emptyMessage = "No matching emoji",
  onSelect,
  disabled,
  className,
}: EmojiPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])
  const searchText = query.trim().toLocaleLowerCase()
  const results = emoji.filter((item) =>
    [item.glyph, item.label, ...(item.keywords ?? [])].some((text) =>
      text.toLocaleLowerCase().includes(searchText),
    ),
  )
  return (
    <Popover
      trigger={
        <Button ref={trigger} variant="secondary" className={className} disabled={disabled}>
          <Smile aria-hidden="true" size={16} />
          {label}
        </Button>
      }
      title={label}
      open={open && !disabled}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setQuery("")
      }}
      initialFocus={search}
      finalFocus={trigger}
    >
      <Input
        ref={search}
        type="search"
        aria-label={searchLabel}
        placeholder={searchLabel}
        value={query}
        onValueChange={setQuery}
      />
      <div className="limo-emoji-grid">
        {results.map((item) => (
          <Button
            key={item.glyph}
            variant="ghost"
            size="sm"
            aria-label={item.label}
            disabled={disabled}
            onClick={() => {
              setOpen(false)
              onSelect(item)
            }}
          >
            {item.glyph}
          </Button>
        ))}
        {results.length === 0 && (
          <p className="limo-emoji-empty" role="status">
            {emptyMessage}
          </p>
        )}
      </div>
    </Popover>
  )
}

export interface SeatMapSeat {
  id: string
  label: string
  status?: "available" | "reserved" | "unavailable"
}

export interface SeatMapRow {
  label: string
  seats: readonly SeatMapSeat[]
}

export interface SeatMapProps {
  label: string
  rows: readonly SeatMapRow[]
  value?: readonly string[]
  defaultValue?: readonly string[]
  maxSelected?: number
  onValueChange?: (ids: string[]) => void
  formatSeatLabel?: (seat: SeatMapSeat) => string
  formatSelection?: (count: number, max: number | undefined) => ReactNode
  className?: string
}

function seatLabel(seat: SeatMapSeat) {
  return seat.status && seat.status !== "available" ? seat.label + ", " + seat.status : seat.label
}

function seatSelection(count: number, max: number | undefined) {
  return max === undefined ? count + " selected" : count + " of " + max + " selected"
}

export function SeatMap({
  label,
  rows,
  value,
  defaultValue = [],
  maxSelected,
  onValueChange,
  formatSeatLabel = seatLabel,
  formatSelection = seatSelection,
  className,
}: SeatMapProps) {
  const [local, setLocal] = useState(defaultValue)
  const available = new Set(
    rows.flatMap((row) =>
      row.seats.filter((seat) => !seat.status || seat.status === "available").map((seat) => seat.id),
    ),
  )
  const selected = new Set((value ?? local).filter((id) => available.has(id)))
  const limit =
    maxSelected === undefined || !Number.isFinite(maxSelected)
      ? undefined
      : Math.max(0, Math.floor(maxSelected))
  function toggle(id: string) {
    const next = selected.has(id) ? [...selected].filter((item) => item !== id) : [...selected, id]
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  return (
    <section aria-label={label} className={clsx("limo-seat-map", className)}>
      <AdaptiveHeight>
        <div className="limo-seat-rows">
          {rows.map((row) => (
            <div className="limo-seat-row" key={row.label} role="group" aria-label={row.label}>
              <span aria-hidden="true">{row.label}</span>
              {row.seats.map((seat) => {
                const pressed = selected.has(seat.id)
                return (
                  <button
                    key={seat.id}
                    type="button"
                    aria-label={formatSeatLabel(seat)}
                    aria-pressed={pressed}
                    disabled={
                      !available.has(seat.id) || (!pressed && limit !== undefined && selected.size >= limit)
                    }
                    data-status={seat.status}
                    onClick={() => toggle(seat.id)}
                  >
                    {seat.label}
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </AdaptiveHeight>
      <span className="limo-seat-summary" role="status">
        {formatSelection(selected.size, limit)}
      </span>
    </section>
  )
}

export interface FilterChip {
  id: string
  label: string
}

export interface FilterChipsProps {
  label: string
  filters: readonly FilterChip[]
  onRemove: (id: string) => void
  formatRemoveLabel?: (filter: FilterChip) => string
  className?: string
}

const filterRemoveLabel = (filter: FilterChip) => "Remove " + filter.label

export function FilterChips({
  label,
  filters,
  onRemove,
  formatRemoveLabel = filterRemoveLabel,
  className,
}: FilterChipsProps) {
  const list = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<{ id: string; index: number } | null>(null)
  useEffect(() => {
    const change = pendingFocus.current
    if (!change || filters.some((filter) => filter.id === change.id)) return
    pendingFocus.current = null
    if (!list.current || list.current.ownerDocument.activeElement !== list.current.ownerDocument.body)
      return
    const buttons = list.current.querySelectorAll("button")
    const next = buttons[Math.min(change.index, buttons.length - 1)] ?? list.current
    next.focus()
  }, [filters])
  return (
    <AdaptiveHeight>
      <div
        ref={list}
        className={clsx("limo-filter-chips", className)}
        role="group"
        aria-label={label}
        tabIndex={-1}
      >
        {filters.map((filter, index) => (
          <button
            key={filter.id}
            className="limo-selection-chip"
            type="button"
            aria-label={formatRemoveLabel(filter)}
            onClick={(event) => {
              pendingFocus.current =
                event.currentTarget === event.currentTarget.ownerDocument.activeElement
                  ? { id: filter.id, index }
                  : null
              onRemove(filter.id)
            }}
          >
            {filter.label}
            <X size={14} aria-hidden="true" />
          </button>
        ))}
      </div>
    </AdaptiveHeight>
  )
}
