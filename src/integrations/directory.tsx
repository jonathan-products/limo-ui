"use client"

import { clsx } from "clsx"
import { ChevronRight, Plug } from "lucide-react"
import { useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge } from "../controls/status.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  category: "Category",
  allCategories: "All categories",
  searchIntegrations: "Search integrations",
  noIntegrations: "No matching integrations.",
  connected: "Connected",
  unavailable: "Unavailable",
  manage: "Manage",
  setup: "Set up",
  manageName: (name: string) => "Manage " + name,
  setupName: (name: string) => "Set up " + name,
  searchEvents: "Search audit events",
  noEvents: "No matching events.",
}
const messages = {
  en,
  "zh-CN": {
    category: "分类",
    allCategories: "全部分类",
    searchIntegrations: "搜索集成",
    noIntegrations: "没有匹配的集成。",
    connected: "已连接",
    unavailable: "不可用",
    manage: "管理",
    setup: "设置",
    manageName: (name: string) => "管理 " + name,
    setupName: (name: string) => "设置 " + name,
    searchEvents: "搜索审计事件",
    noEvents: "没有匹配的事件。",
  },
} satisfies Record<LimoLocale, typeof en>

type Categorized = { category?: string; categoryLabel?: string }
function categoryEntries(items: readonly Categorized[]) {
  const entries = new Map<string, string>()
  for (const { category, categoryLabel } of items) {
    if (category && !entries.has(category)) entries.set(category, categoryLabel ?? category)
  }
  return [...entries].map(([id, label]) => ({ id, label }))
}

export interface IntegrationListing {
  id: string
  name: string
  description: string
  /** Stable category identifier. Existing callers may use the category name. */
  category: string
  /** Optional translated display name; filtering continues to use category. */
  categoryLabel?: string
  /** Extra search terms, including other locale labels, without altering displayed content. */
  searchAliases?: readonly string[]
  status?: "available" | "connected" | "unavailable"
  icon?: ReactNode
}

export interface IntegrationDirectoryProps {
  label: string
  integrations: readonly IntegrationListing[]
  onOpen: (id: string) => void
  emptyMessage?: ReactNode
  className?: string
}

function matches(text: readonly string[], query: string) {
  const needle = query.trim().toLocaleLowerCase()
  return text.some((part) => part.toLocaleLowerCase().includes(needle))
}

function CategoryFilter({
  categories,
  value,
  onValueChange,
}: {
  categories: readonly { id: string; label: string }[]
  value: string
  onValueChange: (value: string) => void
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  return (
    <select
      className="limo-integration-select"
      aria-label={copy.category}
      value={value}
      onChange={(event) => onValueChange(event.currentTarget.value)}
    >
      <option value="">{copy.allCategories}</option>
      {categories.map(({ id, label }) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </select>
  )
}

export function IntegrationDirectory({
  label,
  integrations,
  onOpen,
  emptyMessage,
  className,
}: IntegrationDirectoryProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const categories = categoryEntries(integrations)
  const current = categories.some((item) => item.id === category) ? category : ""
  const shown = integrations.filter(
    (item) =>
      (!current || current === item.category) &&
      matches(
        [
          item.name,
          item.description,
          item.category,
          item.categoryLabel ?? "",
          ...(item.searchAliases ?? []),
        ],
        query,
      ),
  )
  return (
    <section className={clsx("limo-integration-directory", className)} aria-label={label}>
      <div className="limo-integration-actions">
        <Input
          type="search"
          aria-label={copy.searchIntegrations}
          placeholder={copy.searchIntegrations}
          value={query}
          onValueChange={setQuery}
        />
        {categories.length > 0 && (
          <CategoryFilter categories={categories} value={current} onValueChange={setCategory} />
        )}
      </div>
      <AdaptiveHeight className="limo-integration-matches">
        {shown.length ? (
          <ul className="limo-integration-results">
            {shown.map((item) => (
              <li key={item.id}>
                <div className="limo-integration-heading">
                  <span aria-hidden="true">{item.icon ?? <Plug size={16} />}</span>
                  <strong>{item.name}</strong>
                  {item.status === "connected" && <Badge tone="success">{copy.connected}</Badge>}
                  {item.status === "unavailable" && <Badge>{copy.unavailable}</Badge>}
                </div>
                <p>{item.description}</p>
                {item.status !== "unavailable" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={
                      item.status === "connected" ? copy.manageName(item.name) : copy.setupName(item.name)
                    }
                    onClick={() => onOpen(item.id)}
                  >
                    {item.status === "connected" ? copy.manage : copy.setup}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="limo-integration-empty" role="status">
            {emptyMessage === undefined ? copy.noIntegrations : emptyMessage}
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}

export interface AuditEvent {
  id: string
  action: string
  actor: string
  target?: string
  timestamp: string
  dateTime?: string
  /** Stable category identifier. Existing callers may use the category name. */
  category?: string
  categoryLabel?: string
  searchAliases?: readonly string[]
  detail?: ReactNode
}

export interface AuditLogProps {
  label: string
  events: readonly AuditEvent[]
  emptyMessage?: ReactNode
  className?: string
}

function AuditSummary({ event }: { event: AuditEvent }) {
  return (
    <span className="limo-audit-summary">
      <time dateTime={event.dateTime}>{event.timestamp}</time>
      <strong>{event.action}</strong>
      <span>
        {event.actor}
        {event.target && " · " + event.target}
      </span>
      {event.category && <Badge>{event.categoryLabel ?? event.category}</Badge>}
    </span>
  )
}

export function AuditLog({ label, events, emptyMessage, className }: AuditLogProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const categories = categoryEntries(events)
  const current = categories.some((item) => item.id === category) ? category : ""
  const filtered = events.filter(
    (event) =>
      (!current || current === event.category) &&
      matches(
        [
          event.action,
          event.actor,
          event.target ?? "",
          event.category ?? "",
          event.categoryLabel ?? "",
          event.timestamp,
          ...(event.searchAliases ?? []),
        ],
        query,
      ),
  )
  return (
    <section className={clsx("limo-audit-log", className)} aria-label={label}>
      <div className="limo-integration-actions">
        <Input
          type="search"
          aria-label={copy.searchEvents}
          placeholder={copy.searchEvents}
          value={query}
          onValueChange={setQuery}
        />
        {categories.length > 0 && (
          <CategoryFilter categories={categories} value={current} onValueChange={setCategory} />
        )}
      </div>
      <AdaptiveHeight className="limo-integration-matches">
        {filtered.length ? (
          <ol>
            {filtered.map((event) => (
              <li key={event.id}>
                {event.detail != null ? (
                  <details>
                    <summary className="limo-audit-trigger">
                      <ChevronRight aria-hidden="true" className="limo-audit-disclosure" size={14} />
                      <AuditSummary event={event} />
                    </summary>
                    <div className="limo-audit-detail">{event.detail}</div>
                  </details>
                ) : (
                  <AuditSummary event={event} />
                )}
              </li>
            ))}
          </ol>
        ) : (
          <div className="limo-integration-empty" role="status">
            {emptyMessage === undefined ? copy.noEvents : emptyMessage}
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}
