import { AppShell } from "@limo-ui/react"
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { CreateIssue } from "./IssueFields"
import { IssueList, Navigation, Toolbar } from "./IssueList"
import { IssueDetail } from "./IssueDetail"
import {
  belongs,
  emptyFilters,
  initialIssues,
  orders,
  record,
  results,
  type Draft,
  type Issue,
  type Properties,
  type View,
} from "./issues"
import "./linear.css"

export function LinearCase() {
  const [issues, setIssues] = useState(initialIssues)
  const [view, setView] = useState<View>("All issues")
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState(emptyFilters)
  const [order, sort] = useState<(typeof orders)[number]>("Status")
  // undefined previews the first match on wide layouts; null explicitly closes the panel.
  const [selection, select] = useState<string | null>()
  const [creating, setCreating] = useState(false)
  const [comments, setComments] = useState<Record<string, string>>({})
  const rows = useMemo(
    () => results(issues, view, query, filters, order),
    [issues, view, query, filters, order],
  )
  const current = selection === undefined ? rows[0] : issues.find((issue) => issue.id === selection)
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)
  const previous = useRef<HTMLButtonElement | null>(null)
  const focus = useRef<"details" | "row" | null>(null)

  useLayoutEffect(() => {
    if (!focus.current) return
    const row = root.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    if (focus.current === "details") {
      heading.current?.focus({ preventScroll: true })
      row?.scrollIntoView({ block: "nearest" })
    } else {
      const target = previous.current ?? search.current
      target?.focus()
    }
    focus.current = null
  })

  function open(issue: Issue) {
    if (selection === issue.id) {
      heading.current?.focus()
      return
    }
    focus.current = "details"
    select(issue.id)
  }
  function close() {
    previous.current = root.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]') ?? null
    focus.current = "row"
    select(null)
  }
  function change(next: View) {
    setView(next)
    setFilters(emptyFilters)
    setQuery("")
    select(undefined)
  }
  function start() {
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setCreating(true)
  }
  function create(draft: Draft) {
    const issue = {
      ...draft,
      id: `RLY-${Number(issues[0].id.slice(4)) + 1}`,
      history: [{ title: "You created the issue", date: Date.now() }],
    }
    setIssues([issue, ...issues])
    change(belongs(issue, view) ? view : draft.project)
    returnTo.current = null
    setCreating(false)
    open(issue)
  }
  function update(change: Properties | string) {
    if (!current) return
    const updated = record(current, change, Date.now())
    select(current.id)
    setIssues(issues.map((issue) => (issue === current ? updated : issue)))
  }

  function shortcuts(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target
    if (
      creating ||
      event.defaultPrevented ||
      event.nativeEvent.isComposing ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !(target instanceof HTMLElement) ||
      !event.currentTarget.contains(target) ||
      target.closest('input,textarea,[contenteditable],[role="combobox"],[aria-expanded="true"]')
    )
      return
    if (event.key === "Escape" && current) close()
    else if (event.key === "/") {
      if (selection && !search.current?.getClientRects().length) {
        previous.current = null
        focus.current = "row"
        select(null)
      } else search.current?.focus()
    } else if (event.key === "c" && !event.repeat) start()
    else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && target.matches(".relay-row")) {
      const buttons = Array.from(root.current?.querySelectorAll<HTMLButtonElement>(".relay-row") ?? [])
      buttons[
        buttons.findIndex((button) => button === target) + (event.key === "ArrowDown" ? 1 : -1)
      ]?.focus()
    } else return
    event.preventDefault()
  }

  return (
    <div className="relay-case" ref={root} onKeyDown={shortcuts}>
      <AppShell contentAs="section" navigation={<Navigation view={view} change={change} issues={issues} />}>
        <div className="relay-workspace" data-open={Boolean(selection)} data-details={Boolean(current)}>
          <section className="relay-list" aria-label="Issue browser">
            <Toolbar
              view={view}
              change={change}
              count={rows.length}
              search={search}
              query={query}
              setQuery={(next) => {
                setQuery(next)
                select(undefined)
              }}
              filters={filters}
              filter={(next) => {
                setFilters(next)
                select(undefined)
              }}
              order={order}
              sort={sort}
              start={start}
            />
            <div className="relay-results">
              <IssueList
                rows={rows}
                selected={current?.id}
                order={order}
                open={open}
                reset={() => {
                  change(view)
                  search.current?.focus()
                }}
              />
            </div>
          </section>
          {current && (
            <IssueDetail
              issue={current}
              message={comments[current.id] ?? ""}
              setMessage={(message) => setComments({ ...comments, [current.id]: message })}
              rows={rows}
              heading={heading}
              close={close}
              open={open}
              update={update}
            />
          )}
        </div>
      </AppShell>
      <CreateIssue
        open={creating}
        view={view}
        close={() => setCreating(false)}
        create={create}
        returnTo={returnTo}
      />
    </div>
  )
}
