"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { clsx } from "clsx"
import { useState, type ReactNode } from "react"

const en = {
  unavailable: "[Unavailable]",
  circular: "[Circular]",
  depthLimit: "[Depth limit]",
  array: "Array",
  object: "Object",
  more: "{count} more entries",
}
const messages = {
  en,
  "zh-CN": {
    unavailable: "[不可用]",
    circular: "[循环引用]",
    depthLimit: "[深度上限]",
    array: "数组",
    object: "对象",
    more: "还有 {count} 个条目",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface StructuredOutputViewerProps {
  label: string
  value: unknown
  defaultExpandedDepth?: number
  maxDepth?: number
  maxEntriesPerNode?: number
  className?: string
}

function primitiveValue(value: unknown, copy: typeof en): ReactNode {
  if (typeof value === "string") return <code data-value-type="string">{JSON.stringify(value)}</code>
  if (value === null) return <code data-value-type="null">null</code>
  if (typeof value === "number" && !Number.isFinite(value)) return <code data-value-type="null">null</code>
  if (typeof value === "boolean" || typeof value === "number" || typeof value === "bigint")
    return <code data-value-type={typeof value}>{String(value)}</code>
  return <code data-value-type="unsupported">{value === undefined ? "undefined" : copy.unavailable}</code>
}

interface StructuredNodeOptions {
  expandedDepth: number
  maxDepth: number
  maxEntries: number
}

function StructuredBranch({
  summary,
  initiallyOpen,
  children,
}: {
  summary: ReactNode
  initiallyOpen: boolean
  children: () => ReactNode
}) {
  const [open, setOpen] = useState(initiallyOpen)
  return (
    <details open={open || undefined} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>{summary}</summary>
      {open && children()}
    </details>
  )
}

function StructuredNode({
  value,
  name,
  depth,
  ancestors,
  options,
}: {
  value: unknown
  name?: string
  depth: number
  ancestors: ReadonlySet<object>
  options: StructuredNodeOptions
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const nameLabel =
    name === undefined ? null : (
      <span className="limo-structured-key">
        <code>{JSON.stringify(name)}</code>
        <span aria-hidden="true">: </span>
      </span>
    )
  if (value === null || typeof value !== "object")
    return (
      <div className="limo-structured-leaf">
        {nameLabel}
        {primitiveValue(value, copy)}
      </div>
    )
  if (ancestors.has(value))
    return (
      <div className="limo-structured-leaf">
        {nameLabel}
        <code>{copy.circular}</code>
      </div>
    )
  if (depth >= options.maxDepth)
    return (
      <div className="limo-structured-leaf">
        {nameLabel}
        <code>{copy.depthLimit}</code>
      </div>
    )
  const array = Array.isArray(value)
  const keys = Object.keys(value)
  const summary = array ? copy.array + "(" + value.length + ")" : copy.object + "(" + keys.length + ")"
  const parents = new Set([...ancestors, value])
  if (!keys.length)
    return (
      <div className="limo-structured-leaf">
        {nameLabel}
        <code>{array ? "[]" : "{}"}</code>
      </div>
    )
  return (
    <StructuredBranch
      initiallyOpen={depth < options.expandedDepth}
      summary={
        <>
          {nameLabel}
          <span>{summary}</span>
        </>
      }
    >
      {() => (
        <ul>
          {keys.slice(0, options.maxEntries).map((key) => (
            <li key={key}>
              <StructuredNode
                value={Object.getOwnPropertyDescriptor(value, key)?.value}
                name={key}
                depth={depth + 1}
                ancestors={parents}
                options={options}
              />
            </li>
          ))}
          {keys.length > options.maxEntries && (
            <li className="limo-structured-limit">
              {copy.more.replace("{count}", String(keys.length - options.maxEntries))}
            </li>
          )}
        </ul>
      )}
    </StructuredBranch>
  )
}

function boundedLimit(value: number, max: number, fallback: number) {
  return Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : fallback
}

export function StructuredOutputViewer({
  label,
  value,
  defaultExpandedDepth = 1,
  maxDepth = 12,
  maxEntriesPerNode = 100,
  className,
}: StructuredOutputViewerProps) {
  const options = {
    expandedDepth: boundedLimit(defaultExpandedDepth, 24, 1),
    maxDepth: boundedLimit(maxDepth, 24, 12),
    maxEntries: boundedLimit(maxEntriesPerNode, 1000, 100),
  }
  const viewer = (
    <section className={clsx("limo-structured-output", className)} aria-label={label}>
      <StructuredNode value={value} depth={0} ancestors={new Set()} options={options} />
    </section>
  )
  return <AdaptiveHeight>{viewer}</AdaptiveHeight>
}
