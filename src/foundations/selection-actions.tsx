"use client"

import { clsx } from "clsx"
import { Smile, Star, X } from "lucide-react"
import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Popover } from "../overlays/anchored.js"
import { hexColor } from "./hex-color.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

type SelectionLabels = {
  rating: (value: number, max: number) => string
  emoji: string
  search: string
  noEmoji: string
  reserved: string
  unavailable: string
  seat: (name: string, status: string) => string
  seatSelection: (count: number, max: number | undefined) => string
  remove: (label: string) => string
}
const messages = {
  en: {
    rating: (value, max) => value + " of " + max,
    emoji: "Choose emoji",
    search: "Search emoji",
    noEmoji: "No matching emoji",
    reserved: "reserved",
    unavailable: "unavailable",
    seat: (name, status) => name + ", " + status,
    seatSelection: (count, max) =>
      max === undefined ? count + " selected" : count + " of " + max + " selected",
    remove: (label) => "Remove " + label,
  },
  "zh-CN": {
    rating: (value, max) => `${value} 分（满分 ${max} 分）`,
    emoji: "选择表情",
    search: "搜索表情",
    noEmoji: "未找到匹配的表情",
    reserved: "已预订",
    unavailable: "不可用",
    seat: (name, status) => name + "，" + status,
    seatSelection: (count, max) => (max === undefined ? `已选 ${count} 个` : `已选 ${count} / ${max} 个`),
    remove: (label) => "移除 " + label,
  },
} satisfies Record<LimoLocale, SelectionLabels>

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

export function Rating({
  label,
  max = 5,
  value,
  defaultValue = 0,
  onValueChange,
  formatOption,
  name,
  disabled,
  required,
  className,
}: RatingProps) {
  const { locale } = useLimoLocale()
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
                aria-label={(formatOption ?? messages[locale].rating)(score, count)}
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

const zhEmoji: Readonly<Record<string, { label: string; keywords: readonly string[] }>> = {
  "😀": { label: "笑脸", keywords: ["开心", "微笑"] },
  "🤔": { label: "思考脸", keywords: ["思考", "疑问"] },
  "💙": { label: "蓝心", keywords: ["爱", "喜欢"] },
  "👍": { label: "点赞", keywords: ["赞同", "喜欢"] },
  "🙌": { label: "举双手", keywords: ["感谢", "庆祝"] },
  "🎉": { label: "庆祝礼花", keywords: ["庆祝"] },
  "👏": { label: "鼓掌", keywords: ["掌声", "精彩"] },
  "✨": { label: "闪光", keywords: ["星星", "魔法"] },
  "👀": { label: "眼睛", keywords: ["查看", "观察"] },
  "🚀": { label: "火箭", keywords: ["发布", "上线"] },
  "✅": { label: "勾选标记", keywords: ["完成", "是"] },
  "💡": { label: "灯泡", keywords: ["创意", "灵感"] },
}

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
  label,
  emoji,
  searchLabel,
  emptyMessage,
  onSelect,
  disabled,
  className,
}: EmojiPickerProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const title = label ?? copy.emoji
  const searchName = searchLabel ?? copy.search
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const trigger = useRef<HTMLButtonElement>(null)
  const search = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (disabled) setOpen(false)
  }, [disabled])
  const searchText = query.trim().toLocaleLowerCase()
  const results = (emoji ?? defaultEmoji).filter((item) => {
    const translation = emoji === undefined ? zhEmoji[item.glyph] : undefined
    return [
      item.glyph,
      item.label,
      ...(item.keywords ?? []),
      translation?.label ?? "",
      ...(translation?.keywords ?? []),
    ].some((text) => text.toLocaleLowerCase().includes(searchText))
  })
  return (
    <Popover
      trigger={
        <Button ref={trigger} variant="secondary" className={className} disabled={disabled}>
          <Smile aria-hidden="true" size={16} />
          {title}
        </Button>
      }
      title={title}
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
        aria-label={searchName}
        placeholder={searchName}
        value={query}
        onValueChange={setQuery}
      />
      <div className="limo-emoji-grid">
        {results.map((item) => (
          <Button
            key={item.glyph}
            variant="ghost"
            size="sm"
            aria-label={
              locale === "zh-CN" && emoji === undefined
                ? (zhEmoji[item.glyph]?.label ?? item.label)
                : item.label
            }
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
            {emptyMessage === undefined ? copy.noEmoji : emptyMessage}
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
  /** Stable row identity when its presentation label changes. */
  id?: string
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

export function SeatMap({
  label,
  rows,
  value,
  defaultValue = [],
  maxSelected,
  onValueChange,
  formatSeatLabel,
  formatSelection,
  className,
}: SeatMapProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  function formatSeat(seat: SeatMapSeat) {
    if (formatSeatLabel) return formatSeatLabel(seat)
    return seat.status && seat.status !== "available"
      ? copy.seat(seat.label, copy[seat.status])
      : seat.label
  }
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
            <div className="limo-seat-row" key={row.id ?? row.label} role="group" aria-label={row.label}>
              <span aria-hidden="true">{row.label}</span>
              {row.seats.map((seat) => {
                const pressed = selected.has(seat.id)
                return (
                  <button
                    key={seat.id}
                    type="button"
                    aria-label={formatSeat(seat)}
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
        {(formatSelection ?? copy.seatSelection)(selected.size, limit)}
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

export function FilterChips({ label, filters, onRemove, formatRemoveLabel, className }: FilterChipsProps) {
  const { locale } = useLimoLocale()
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
            aria-label={
              formatRemoveLabel ? formatRemoveLabel(filter) : messages[locale].remove(filter.label)
            }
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
