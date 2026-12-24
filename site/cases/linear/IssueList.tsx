import { useLinearLocale } from "./locale"
import {
  AdaptiveHeight,
  useRowSelection,
  Avatar,
  Button,
  EmptyState,
  Popover,
  SearchField,
  Select,
} from "@limo-ui/react"
import {
  ArrowDownWideNarrow,
  Box,
  ListChecks,
  Square,
  SquareCheck,
  Check,
  UserCheck,
  Command,
  Star,
  X,
  CircleUserRound,
  Layers,
  ListFilter,
  Monitor,
  Orbit,
  Plus,
  Smartphone,
  UserRound,
  UserRoundMinus,
} from "lucide-react"
import { useRef, type RefObject } from "react"
import { Choice, StatusMark, PriorityMark } from "./IssueFields"
import {
  belongs,
  canApply,
  emptyFilters,
  me,
  orders,
  owner,
  people,
  priorities,
  statuses,
  views,
  type BatchAction,
  type Filters,
  type Issue,
  type View,
} from "./issues"

const icons = {
  "All issues": Layers,
  "My issues": CircleUserRound,
  Unassigned: UserRoundMinus,
  "Atlas mobile": Smartphone,
  "Studio web": Monitor,
  "Relay API": Box,
}
export function Project({ name }: { name: View }) {
  const { text } = useLinearLocale()
  const Icon = icons[name]
  return (
    <span className="relay-project" data-project={name}>
      <Icon size={15} aria-hidden />
      {text(name)}
    </span>
  )
}

export function Navigation({
  view,
  change,
  issues,
  jump,
}: {
  jump: (issue: Issue) => void
  view: View
  change: (view: View) => void
  issues: Issue[]
}) {
  const { t, field, locale } = useLinearLocale()
  const nav = useRef<HTMLElement>(null)
  useRowSelection(nav, "[aria-current]", view, views)
  function item(name: View) {
    return (
      <button
        key={name}
        aria-current={name === view ? "page" : undefined}
        onClick={() => change(name)}
        type="button"
      >
        <Project name={name} />
        <span>{issues.filter((issue) => belongs(issue, name)).length}</span>
      </button>
    )
  }
  return (
    <div className="relay-sidebar">
      <div className="relay-brand">
        <span>
          <Orbit size={19} />
        </span>
        Relay
      </div>
      <nav ref={nav} aria-label={t("Issue views")}>
        <p>{t("Workspace")}</p>
        {views.slice(0, 3).map(item)}
        <p>{t("Projects")}</p>
        {views.slice(3).map(item)}
      </nav>
      <AdaptiveHeight>
        <div className="relay-pins">
          <p>{t("Favorites")}</p>
          {issues.some((i) => i.favorite) ? (
            issues
              .filter((i) => i.favorite)
              .map((issue) => (
                <button
                  type="button"
                  key={issue.id}
                  title={field(issue, "title")}
                  aria-label={
                    locale === "zh-CN"
                      ? "打开收藏问题：" + field(issue, "title")
                      : "Open favorite " + issue.title
                  }
                  onClick={() => jump(issue)}
                >
                  <Star size={14} />
                  <span>{field(issue, "title")}</span>
                </button>
              ))
          ) : (
            <small>{t("Star an issue to keep it here.")}</small>
          )}
        </div>
      </AdaptiveHeight>
      <div className="relay-profile">
        <Avatar alt={me.name} fallback={me.initials} data-person={me.id} size="sm" />
        <div>
          {me.name}
          <small>{t("Linear-inspired demo")}</small>
        </div>
      </div>
    </div>
  )
}

type Order = (typeof orders)[number]
interface ToolbarProps {
  view: View
  change: (view: View) => void
  count: number
  search: RefObject<HTMLInputElement | null>
  query: string
  setQuery: (query: string) => void
  filters: Filters
  filter: (next: Filters) => void
  order: Order
  sort: (order: Order) => void
  multi: boolean
  selectMany: () => void
  commands: () => void
  start: () => void
}
export function Toolbar({
  view,
  change,
  count,
  search,
  query,
  setQuery,
  filters,
  filter,
  order,
  sort,
  start,
  commands,
  multi,
  selectMany,
}: ToolbarProps) {
  const { t, text, locale } = useLinearLocale()
  return (
    <>
      <header className="relay-top">
        <h2>
          <Project name={view} />
        </h2>
        <div className="relay-mobile">
          <Choice label={t("Issue view")} options={views} value={view} onChange={change} />
        </div>
        <span className="relay-count" role="status" aria-label={t("Issue count")}>
          {count}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="relay-trigger"
          aria-label={t("Commands")}
          title={t("Commands (⌘ K / Ctrl K)")}
          aria-keyshortcuts="Meta+k Control+k"
          onClick={commands}
        >
          <Command size={14} />
          <span>K</span>
          <span className="relay-command-label">{t("Commands")}</span>
        </Button>
        <Button
          variant="accent"
          size="sm"
          onClick={() => start()}
          aria-keyshortcuts="c"
          aria-label={t("New issue")}
        >
          <Plus size={15} />
          <span>{t("New issue")}</span> <kbd aria-hidden="true" data-key="C" />
        </Button>
      </header>
      <div className="relay-tools">
        <SearchField
          size="sm"
          ref={search}
          aria-label={t("Search issues")}
          aria-keyshortcuts="/"
          placeholder={t("Search issues…")}
          clearLabel={t("Clear search")}
          value={query}
          onValueChange={setQuery}
        />
        <Button
          variant="ghost"
          iconOnly
          size="sm"
          className="relay-multi"
          aria-pressed={multi}
          disabled={!count && !multi}
          onClick={selectMany}
          aria-label={t("Select issues")}
          title={t("Select issues (X)")}
        >
          <ListChecks size={17} />
        </Button>
        <FilterMenu filters={filters} filter={filter} />
        <div className="relay-sort">
          <ArrowDownWideNarrow size={14} />
          <Choice label={t("Sort by")} options={orders} value={order} onChange={sort} />
        </div>
      </div>
      <AdaptiveHeight>
        <div className="relay-filters">
          {Object.entries(filters)
            .filter(([, value]) => value)
            .map(([key, value]) => {
              const label = key === "assignee" ? (owner(value)?.name ?? "Unassigned") : value
              return (
                <Button
                  key={key}
                  size="sm"
                  variant="ghost"
                  aria-label={
                    locale === "zh-CN"
                      ? `${text(label)}，移除${text(key[0].toUpperCase() + key.slice(1))}筛选`
                      : label + ", remove " + key + " filter"
                  }
                  onClick={() => {
                    filter({ ...filters, [key]: "" })
                    search.current?.focus()
                  }}
                >
                  {text(label)}
                  <X size={12} />
                </Button>
              )
            })}
        </div>
      </AdaptiveHeight>
    </>
  )
}

function FilterMenu({ filters, filter }: Pick<ToolbarProps, "filters" | "filter">) {
  const { t, text } = useLinearLocale()
  const count = Object.values(filters).filter(Boolean).length
  function field(key: keyof Filters, label: string, options: { value: string; label: string }[]) {
    return (
      <Select
        aria-label={label}
        size="sm"
        value={filters[key]}
        options={[{ value: "", label: text("Any " + key) }, ...options]}
        onValueChange={(next) => filter({ ...filters, [key]: next })}
      />
    )
  }
  const options = (items: readonly string[]) => items.map((value) => ({ value, label: text(value) }))
  return (
    <Popover
      title={t("Filter issues")}
      className="relay-popover"
      align="end"
      trigger={
        <Button size="sm" variant="secondary" data-active={count > 0}>
          <ListFilter size={15} />
          {t("Filter")}
          {count > 0 ? " · " + count : ""}
        </Button>
      }
    >
      <div className="relay-form">
        {field("status", t("Filter by status"), options(statuses))}
        {field("priority", t("Filter by priority"), options(priorities))}
        {field("assignee", t("Filter by assignee"), [
          { value: "none", label: t("Unassigned") },
          ...people.map(({ id, name }) => ({ value: id, label: name })),
        ])}
        <Button size="sm" variant="ghost" disabled={!count} onClick={() => filter(emptyFilters)}>
          {t("Reset filters")}
        </Button>
      </div>
    </Popover>
  )
}

function IssueRow({
  issue,
  active,
  open,
  multi,
}: {
  multi: boolean
  issue: Issue
  active: boolean
  open: () => void
}) {
  const { t, text, field } = useLinearLocale()
  const person = owner(issue.assignee)
  return (
    <button type="button" className="relay-row" data-issue={issue.id} aria-pressed={active} onClick={open}>
      {multi ? (
        <span className="relay-box">{active ? <SquareCheck size={16} /> : <Square size={16} />}</span>
      ) : (
        <PriorityMark priority={issue.priority} />
      )}
      <span className="relay-id">{issue.id}</span>
      <StatusMark status={issue.status} />
      <span className="relay-summary">{field(issue, "title")}</span>
      <span className="relay-row-meta">
        {issue.steps && (
          <span className="relay-step-count">
            {issue.steps.filter((step) => step.done).length}/{issue.steps.length}
          </span>
        )}
        {issue.label && (
          <span className="relay-label" data-label={issue.label}>
            {text(issue.label)}
          </span>
        )}
        <Project name={issue.project} />
      </span>
      {person ? (
        <Avatar
          data-person={person.id}
          size="sm"
          alt={person.name}
          title={person.name}
          fallback={person.initials}
        />
      ) : (
        <UserRound role="img" aria-label={t("Unassigned")} size={16} />
      )}
    </button>
  )
}

interface ListProps {
  filtered: boolean
  batch: string[] | null
  toggle: (id: string) => void
  start: (status: Issue["status"]) => void
  rows: Issue[]
  selected?: string
  order: Order
  open: (issue: Issue) => void
  reset: () => void
}
export function IssueList({
  filtered,
  batch,
  toggle,
  start,
  rows,
  selected,
  order,
  open,
  reset,
}: ListProps) {
  const { t, text, locale } = useLinearLocale()
  const list = useRef<HTMLDivElement>(null)
  useRowSelection(
    list,
    ':scope[data-batch="false"] .relay-row[aria-pressed="true"]',
    batch ? null : selected,
    rows,
  )
  const groups = order === "Status" ? statuses : []
  const row = (issue: Issue) => (
    <IssueRow
      key={issue.id}
      issue={issue}
      multi={!!batch}
      active={batch ? batch.includes(issue.id) : issue.id === selected}
      open={() => (batch ? toggle(issue.id) : open(issue))}
    />
  )
  if (!rows.length)
    return (
      <EmptyState
        title={t(filtered ? "No matching issues" : "No issues in this view")}
        description={t(
          filtered ? "Try a different search or clear your filters." : "Open all issues to find more work.",
        )}
        action={
          <Button variant="secondary" onClick={reset}>
            {t(filtered ? "Clear filters" : "Show all issues")}
          </Button>
        }
      />
    )
  return (
    <div ref={list} className="relay-rows" data-batch={!!batch} role="group" aria-label={t("Issues")}>
      {groups.length
        ? groups.map((status) => {
            const items = rows.filter((issue) => issue.status === status)
            return items.length ? (
              <section key={status}>
                <h3>
                  <StatusMark status={status} />
                  {text(status)}
                  <span>{items.length}</span>
                  <Button
                    iconOnly
                    variant="ghost"
                    size="sm"
                    aria-label={
                      locale === "zh-CN" ? "在" + text(status) + "中新建问题" : "Create issue in " + status
                    }
                    title={
                      locale === "zh-CN" ? "在" + text(status) + "中新建问题" : "Create issue in " + status
                    }
                    onClick={() => start(status)}
                  >
                    <Plus size={15} />
                  </Button>
                </h3>
                {items.map(row)}
              </section>
            ) : null
          })
        : rows.map(row)}
    </div>
  )
}

interface BatchProps {
  checked: Issue[]
  rows: Issue[]
  batch: string[] | null
  setBatch: (ids: string[] | null) => void
  run: (action: BatchAction) => void
  message?: string
  restore: () => void
  dismiss: () => void
}
export function BatchBar({ checked, rows, batch, setBatch, run, message, restore, dismiss }: BatchProps) {
  const { t, locale } = useLinearLocale()
  const count = checked.length
  const all = rows.length === count
  return (
    <AdaptiveHeight>
      {batch ? (
        <div className="relay-batch">
          <span role="status">{locale === "zh-CN" ? `已选择 ${count} 项` : `${count} selected`}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setBatch(all ? [] : rows.map((item) => item.id))}
          >
            {t(all ? "Clear" : "Select all")}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!canApply(checked, "assign")}
            aria-label={t("Assign selected to me")}
            title={t("Assign selected to me")}
            onClick={() => run("assign")}
          >
            <UserCheck size={16} />
            <span>{t("Assign to me")}</span>
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!canApply(checked, "complete")}
            aria-label={t("Complete selected")}
            title={t("Complete selected")}
            onClick={() => run("complete")}
          >
            <Check size={16} />
            <span>{t("Complete")}</span>
          </Button>
          <Button
            iconOnly
            size="sm"
            variant="ghost"
            aria-label={t("Exit selection")}
            onClick={(event) => {
              event.currentTarget
                .closest(".relay-list")
                ?.querySelector<HTMLButtonElement>(".relay-multi")
                ?.focus()
              setBatch(null)
            }}
          >
            <X size={15} />
          </Button>
        </div>
      ) : message ? (
        <div className="relay-batch">
          <span role="status">{message}</span>
          <Button variant="ghost" size="sm" onClick={restore}>
            {t("Undo")}
          </Button>
          <Button iconOnly size="sm" variant="ghost" aria-label={t("Dismiss update")} onClick={dismiss}>
            <X size={15} />
          </Button>
        </div>
      ) : null}
    </AdaptiveHeight>
  )
}
