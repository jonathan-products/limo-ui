"use client"

import { clsx } from "clsx"
import { ChevronRight, Plug } from "lucide-react"
import { useState, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge } from "../controls/status.js"

export interface IntegrationListing {
  id: string
  name: string
  description: string
  category: string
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
  categories: readonly string[]
  value: string
  onValueChange: (value: string) => void
}) {
  return (
    <select
      className="limo-integration-select"
      aria-label="Category"
      value={value}
      onChange={(event) => onValueChange(event.currentTarget.value)}
    >
      <option value="">All categories</option>
      {categories.map((category) => (
        <option key={category} value={category}>
          {category}
        </option>
      ))}
    </select>
  )
}

export function IntegrationDirectory({
  label,
  integrations,
  onOpen,
  emptyMessage = "No matching integrations.",
  className,
}: IntegrationDirectoryProps) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const categories = [...new Set(integrations.map((item) => item.category).filter(Boolean))]
  const current = categories.includes(category) ? category : ""
  const shown = integrations.filter(
    (item) =>
      (!current || current === item.category) &&
      matches([item.name, item.description, item.category], query),
  )
  return (
    <section className={clsx("limo-integration-directory", className)} aria-label={label}>
      <div className="limo-integration-actions">
        <Input
          type="search"
          aria-label="Search integrations"
          placeholder="Search integrations"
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
                  {item.status === "connected" && <Badge tone="success">Connected</Badge>}
                  {item.status === "unavailable" && <Badge>Unavailable</Badge>}
                </div>
                <p>{item.description}</p>
                {item.status !== "unavailable" && (
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={(item.status === "connected" ? "Manage " : "Set up ") + item.name}
                    onClick={() => onOpen(item.id)}
                  >
                    {item.status === "connected" ? "Manage" : "Set up"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="limo-integration-empty" role="status">
            {emptyMessage}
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
  category?: string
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
      {event.category && <Badge>{event.category}</Badge>}
    </span>
  )
}

export function AuditLog({
  label,
  events,
  emptyMessage = "No matching events.",
  className,
}: AuditLogProps) {
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const categories = [...new Set(events.flatMap((event) => event.category || []))]
  const current = categories.includes(category) ? category : ""
  const filtered = events.filter(
    (event) =>
      (!current || current === event.category) &&
      matches(
        [event.action, event.actor, event.target ?? "", event.category ?? "", event.timestamp],
        query,
      ),
  )
  return (
    <section className={clsx("limo-audit-log", className)} aria-label={label}>
      <div className="limo-integration-actions">
        <Input
          type="search"
          aria-label="Search audit events"
          placeholder="Search audit events"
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
            {emptyMessage}
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}
