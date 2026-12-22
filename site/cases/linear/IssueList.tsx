import { Avatar, Button, EmptyState, Popover, SearchField, Select } from "@limo-ui/react"
import {
  ArrowDownWideNarrow,
  Box,
  Circle,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleFadingArrowUp,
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
import { useRowSelection } from "../../../src/useRowSelection"
import { Choice } from "./IssueFields"
import {
  belongs,
  emptyFilters,
  me,
  orders,
  owner,
  people,
  priorities,
  statuses,
  views,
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
  const Icon = icons[name]
  return (
    <span className="relay-project" data-project={name}>
      <Icon size={15} aria-hidden />
      {name}
    </span>
  )
}

export function Navigation({
  view,
  change,
  issues,
}: {
  view: View
  change: (view: View) => void
  issues: Issue[]
}) {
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
      <nav ref={nav} aria-label="Issue views">
        <p>Workspace</p>
        {views.slice(0, 3).map(item)}
        <p>Projects</p>
        {views.slice(3).map(item)}
      </nav>
      <div className="relay-profile">
        <Avatar alt={me.name} fallback={me.initials} data-person={me.id} size="sm" />
        <div>
          {me.name}
          <small>Linear-inspired demo</small>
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
}: ToolbarProps) {
  return (
    <>
      <header className="relay-top">
        <h2>
          <Project name={view} />
        </h2>
        <div className="relay-mobile">
          <Choice label="Issue view" options={views} value={view} onChange={change} />
        </div>
        <span className="relay-count" role="status" aria-label="Issue count">
          {count}
        </span>
        <Button variant="accent" size="sm" onClick={start} aria-keyshortcuts="c" aria-label="New issue">
          <Plus size={15} />
          <span>New issue</span> <kbd aria-hidden="true" data-key="C" />
        </Button>
      </header>
      <div className="relay-tools">
        <SearchField
          size="sm"
          ref={search}
          aria-label="Search issues"
          aria-keyshortcuts="/"
          placeholder="Search issues   /"
          value={query}
          onValueChange={setQuery}
        />
        <FilterMenu filters={filters} filter={filter} />
        <div className="relay-sort">
          <ArrowDownWideNarrow size={14} />
          <Choice label="Sort by" options={orders} value={order} onChange={sort} />
        </div>
      </div>
    </>
  )
}

function FilterMenu({ filters, filter }: Pick<ToolbarProps, "filters" | "filter">) {
  const count = Object.values(filters).filter(Boolean).length
  function field(key: keyof Filters, label: string, options: { value: string; label: string }[]) {
    return (
      <Select
        aria-label={label}
        size="sm"
        value={filters[key]}
        options={[{ value: "", label: "Any " + key }, ...options]}
        onValueChange={(next) => filter({ ...filters, [key]: next })}
      />
    )
  }
  const options = (items: readonly string[]) => items.map((value) => ({ value, label: value }))
  return (
    <Popover
      title="Filter issues"
      className="relay-popover"
      align="end"
      trigger={
        <Button size="sm" variant="secondary" data-active={count > 0}>
          <ListFilter size={15} />
          Filter{count > 0 ? " · " + count : ""}
        </Button>
      }
    >
      <div className="relay-form">
        {field("status", "Filter by status", options(statuses))}
        {field("priority", "Filter by priority", options(priorities))}
        {field("assignee", "Filter by assignee", [
          { value: "none", label: "Unassigned" },
          ...people.map(({ id, name }) => ({ value: id, label: name })),
        ])}
        <Button size="sm" variant="ghost" disabled={!count} onClick={() => filter(emptyFilters)}>
          Reset filters
        </Button>
      </div>
    </Popover>
  )
}

const marks = {
  "In progress": CircleFadingArrowUp,
  "In review": CircleDot,
  Todo: Circle,
  Backlog: CircleDashed,
  Done: CircleCheck,
}
function StatusMark({ status }: { status: Issue["status"] }) {
  const Mark = marks[status]
  return <Mark aria-label={status} role="img" size={15} data-status={status} />
}
function IssueRow({ issue, active, open }: { issue: Issue; active: boolean; open: () => void }) {
  const person = owner(issue.assignee)
  return (
    <button type="button" className="relay-row" aria-pressed={active} onClick={open}>
      <span
        className="relay-priority"
        role="img"
        aria-label={issue.priority + " priority"}
        title={issue.priority + " priority"}
        data-priority={issue.priority}
      >
        {issue.priority === "Urgent" ? (
          "!"
        ) : (
          <>
            <i />
            <i />
            <i />
          </>
        )}
      </span>
      <span className="relay-id">{issue.id}</span>
      <StatusMark status={issue.status} />
      <span className="relay-summary">{issue.title}</span>
      <Project name={issue.project} />
      {person ? (
        <Avatar
          data-person={person.id}
          size="sm"
          alt={person.name}
          title={person.name}
          fallback={person.initials}
        />
      ) : (
        <UserRound role="img" aria-label="Unassigned" size={16} />
      )}
    </button>
  )
}

interface ListProps {
  rows: Issue[]
  selected?: string
  order: Order
  open: (issue: Issue) => void
  reset: () => void
}
export function IssueList({ rows, selected, order, open, reset }: ListProps) {
  const list = useRef<HTMLDivElement>(null)
  useRowSelection(list, '[aria-pressed="true"]', selected, rows)
  const groups = order === "Status" ? statuses : []
  const row = (issue: Issue) => (
    <IssueRow key={issue.id} issue={issue} active={issue.id === selected} open={() => open(issue)} />
  )
  if (!rows.length)
    return (
      <EmptyState
        title="No matching issues"
        description="Try another search or view."
        action={
          <Button variant="secondary" onClick={reset}>
            Clear filters
          </Button>
        }
      />
    )
  return (
    <div ref={list} className="relay-rows" role="group" aria-label="Issues">
      {groups.length
        ? groups.map((status) => {
            const items = rows.filter((issue) => issue.status === status)
            return items.length ? (
              <section key={status}>
                <h3>
                  <StatusMark status={status} />
                  {status}
                  <span>{items.length}</span>
                </h3>
                {items.map(row)}
              </section>
            ) : null
          })
        : rows.map(row)}
    </div>
  )
}
