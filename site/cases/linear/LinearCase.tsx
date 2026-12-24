import { useLocale, type Locale } from "../../i18n"
import { LinearLocale, useLinearLocale } from "./locale"
import { AppShell, CommandPalette } from "@limo-ui/react"
import { CheckCircle, Pencil, Plus, Star, UserCheck, ListFilter } from "lucide-react"
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react"
import { CreateIssue, EditIssue, StatusMark } from "./IssueFields"
import { IssueList, Navigation, Toolbar, BatchBar } from "./IssueList"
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
  defaults,
  me,
  views,
  type Change,
  applyBatch,
  canApply,
  type BatchAction,
  type View,
  type Filters,
} from "./issues"
import "./linear.css"
import "./relay-actions.css"

interface BatchUndo {
  previous: Issue[]
  count: number
  action: BatchAction
  checked: string[]
  view: View
  query: string
  filters: Filters
  order: (typeof orders)[number]
}

export function LinearCase({ locale }: { locale?: Locale } = {}) {
  const site = useLocale()
  return (
    <LinearLocale.Provider value={locale ?? site.locale}>
      <LinearWorkspace />
    </LinearLocale.Provider>
  )
}

function LinearWorkspace() {
  const { locale, t, text, field } = useLinearLocale()
  const [issues, setIssues] = useState(initialIssues)
  const [view, setView] = useState<View>("All issues")
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState(emptyFilters)
  const [order, sort] = useState<(typeof orders)[number]>("Status")
  // undefined previews the first match on wide layouts; null explicitly closes the panel.
  const [selection, select] = useState<string | null>()
  const [creating, setCreating] = useState(false)
  const [initial, setInitial] = useState(() => defaults(view, filters))
  const [batch, setBatch] = useState<string[] | null>(null)
  const [undo, setUndo] = useState<BatchUndo | null>(null)
  const [commandId, setCommandId] = useState<string>()
  const commandIssue = issues.find((issue) => issue.id === commandId)
  const filtered = Boolean(query.trim() || Object.values(filters).some(Boolean))
  const [commands, setCommands] = useState(false)
  const [editing, setEditing] = useState(false)
  const [comments, setComments] = useState<Record<string, string>>({})
  const rows = useMemo(
    () => results(issues, view, query, filters, order, locale),
    [issues, view, query, filters, order, locale],
  )
  const checked = rows.filter((row) => batch?.includes(row.id))
  const current = selection === undefined ? rows[0] : issues.find((issue) => issue.id === selection)
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const root = useRef<HTMLDivElement>(null)
  const returnTo = useRef<HTMLElement | null>(null)
  const previous = useRef<HTMLButtonElement | null>(null)
  const focus = useRef<"details" | "row" | "reveal" | "batch" | null>(null)

  useLayoutEffect(() => {
    if (!focus.current) return
    const row = root.current?.querySelector<HTMLButtonElement>('.relay-row[aria-pressed="true"]')
    if (focus.current === "batch") row?.focus()
    else if (focus.current === "reveal") row?.scrollIntoView({ block: "nearest" })
    else if (focus.current === "details") {
      heading.current?.focus({ preventScroll: true })
      row?.scrollIntoView({ block: "nearest" })
    } else {
      const target = previous.current ?? search.current
      target?.focus()
    }
    focus.current = null
  })

  function toggle(id: string) {
    setBatch((ids) => (ids?.includes(id) ? ids.filter((item) => item !== id) : [...(ids ?? []), id]))
  }
  function runBatch(action: BatchAction) {
    if (!canApply(checked, action)) return
    const next = applyBatch(issues, checked, action, Date.now())
    const count = next.filter((item, i) => item !== issues[i]).length
    setUndo({
      previous: issues,
      checked: checked.map((issue) => issue.id),
      view,
      query,
      filters,
      order,
      count,
      action,
    })
    setIssues(next)
    setBatch(null)
    search.current?.focus()
  }
  function restoreBatch() {
    if (!undo) return
    setIssues(undo.previous)
    setView(undo.view)
    setQuery(undo.query)
    setFilters(undo.filters)
    sort(undo.order)
    // Do not reopen a detail the user closed. On compact screens it would hide the batch.
    setBatch(undo.checked)
    focus.current = "batch"
    setUndo(null)
  }
  function open(issue: Issue) {
    if (selection === issue.id) {
      heading.current?.focus()
      return
    }
    focus.current = "details"
    select(issue.id)
  }
  function close() {
    previous.current =
      root.current?.querySelector<HTMLButtonElement>('.relay-row[aria-pressed="true"]') ?? null
    focus.current = "row"
    select(null)
  }
  function change(next: View) {
    setBatch(null)
    setView(next)
    setFilters(emptyFilters)
    setQuery("")
    select(undefined)
  }
  function jump(issue: Issue) {
    setBatch(null)
    if (current === issue && selection === issue.id) {
      heading.current?.focus()
      return
    }
    if (!rows.includes(issue)) change("All issues")
    focus.current = "details"
    select(issue.id)
    if (current === issue) heading.current?.focus()
  }
  function createOrigin() {
    const target = document.activeElement
    // Entering Create removes the temporary batch bar.
    if (target?.closest(".relay-batch"))
      return root.current?.querySelector<HTMLButtonElement>(".relay-multi") ?? null
    return target instanceof HTMLElement ? target : null
  }
  function start(status?: Issue["status"]) {
    setBatch(null)
    setInitial(defaults(view, filters, status))
    if (!commands) returnTo.current = createOrigin()
    setCreating(true)
  }
  function create(draft: Draft) {
    setUndo(null)
    setBatch(null)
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
  function update(change: Change, target = current) {
    if (!target) return
    setUndo(null)
    setBatch(null)
    focus.current = target === current ? "reveal" : "details"
    const updated = record(target, change, Date.now())
    select(target.id)
    setIssues(issues.map((issue) => (issue === target ? updated : issue)))
  }
  function favorite(target = current) {
    setUndo(null)
    setBatch(null)
    setIssues(issues.map((issue) => (issue === target ? { ...issue, favorite: !issue.favorite } : issue)))
  }
  function finish(target = current) {
    if (!target) return
    const { assignee, priority, status, resume } = target
    update({ assignee, priority, status: status === "Done" ? (resume ?? "Todo") : "Done" }, target)
  }
  function showCommands(id?: string) {
    // A command can hand focus straight to Create before its own dialog unmounts.
    returnTo.current = createOrigin()
    setCommandId(id ?? (heading.current?.getClientRects().length ? current?.id : undefined))
    setCommands(true)
  }
  function move(direction: number) {
    const index = rows.findIndex((row) => row === current)
    const next = rows[index + direction]
    if (index >= 0 && next) open(next)
  }
  // The host reserves this shortcut for the active case. Ignore sibling overlays and editors.
  useLayoutEffect(() => {
    function commandKey(event: globalThis.KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.key.toLowerCase() !== "k" ||
        !(event.metaKey || event.ctrlKey)
      )
        return
      const el = event.target
      if (
        !(el instanceof HTMLElement) ||
        creating ||
        editing ||
        commands ||
        el.closest("textarea,input,[contenteditable],[aria-expanded=true]")
      )
        return
      if (el !== document.body && !root.current?.contains(el)) return
      event.preventDefault()
      const target = el.closest<HTMLElement>(".relay-row")?.dataset.issue
      showCommands(target)
    }
    document.addEventListener("keydown", commandKey)
    return () => document.removeEventListener("keydown", commandKey)
  }, [creating, editing, commands, current])

  function shortcuts(event: KeyboardEvent<HTMLDivElement>) {
    const target = event.target
    if (
      creating ||
      editing ||
      commands ||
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
    if (event.key === "Escape" && batch) {
      if (target.closest(".relay-batch"))
        root.current?.querySelector<HTMLButtonElement>(".relay-multi")?.focus()
      setBatch(null)
    } else if (event.key === "x" && target.dataset.issue && !event.repeat) toggle(target.dataset.issue)
    else if (event.key === "Escape" && current) close()
    else if (event.key === "/") {
      if (!search.current?.getClientRects().length) {
        previous.current = null
        focus.current = "row"
        select(null)
      } else search.current?.focus()
    } else if (event.key === "c" && !event.repeat) start()
    else if (event.key === "e" && current && target.closest(".relay-detail")) setEditing(true)
    else if (["j", "k", "ArrowDown", "ArrowUp"].includes(event.key) && target.closest(".relay-detail"))
      move(["j", "ArrowDown"].includes(event.key) ? 1 : -1)
    else if (
      (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "j" || event.key === "k") &&
      target.matches(".relay-row")
    ) {
      const buttons = Array.from(root.current?.querySelectorAll<HTMLButtonElement>(".relay-row") ?? [])
      buttons[
        buttons.findIndex((button) => button === target) + (["ArrowDown", "j"].includes(event.key) ? 1 : -1)
      ]?.focus()
    } else return
    event.preventDefault()
  }

  const actions = [
    { id: "create", label: t("Create issue"), shortcut: "C", icon: <Plus />, onSelect: () => start() },
    {
      id: "clear",
      label: t("Clear search and filters"),
      icon: <ListFilter />,
      onSelect: () => change(view),
    },
  ]
  const contextual = batch
    ? [
        {
          id: "bulk-assign",
          label: t("Assign selected to me"),
          icon: <UserCheck />,
          disabled: !canApply(checked, "assign"),
          onSelect: () => runBatch("assign"),
        },
        {
          id: "bulk-done",
          label: t("Complete selected"),
          icon: <CheckCircle />,
          disabled: !canApply(checked, "complete"),
          onSelect: () => runBatch("complete"),
        },
      ]
    : commandIssue
      ? [
          {
            id: "edit",
            label: t("Edit issue"),
            icon: <Pencil />,
            onSelect: () => {
              select(commandIssue.id)
              setEditing(true)
            },
          },
          {
            id: "finish",
            label: t(commandIssue.status === "Done" ? "Reopen issue" : "Mark done"),
            icon: <CheckCircle />,
            onSelect: () => finish(commandIssue),
          },
          {
            id: "favorite",
            label: t(commandIssue.favorite ? "Remove from favorites" : "Add to favorites"),
            icon: <Star />,
            onSelect: () => favorite(commandIssue),
          },
          ...(commandIssue.assignee === me.id
            ? []
            : [
                {
                  id: "assign",
                  label: t("Assign to me"),
                  icon: <UserCheck />,
                  onSelect: () =>
                    update(
                      { status: commandIssue.status, priority: commandIssue.priority, assignee: me.id },
                      commandIssue,
                    ),
                },
              ]),
        ]
      : []
  return (
    <div className="relay-case" lang={locale} ref={root} onKeyDown={shortcuts}>
      <AppShell
        contentAs="section"
        skipLabel={t("Skip to content")}
        navigation={<Navigation jump={jump} view={view} change={change} issues={issues} />}
      >
        <div className="relay-workspace" data-open={Boolean(selection)} data-details={Boolean(current)}>
          <section className="relay-list" aria-label={t("Issue browser")}>
            <Toolbar
              multi={batch !== null}
              selectMany={() => setBatch(batch ? null : [])}
              commands={() => showCommands()}
              view={view}
              change={change}
              count={rows.length}
              search={search}
              query={query}
              setQuery={(next) => {
                setBatch(null)
                setQuery(next)
                select(undefined)
              }}
              filters={filters}
              filter={(next) => {
                setBatch(null)
                setFilters(next)
                select(undefined)
              }}
              order={order}
              sort={sort}
              start={start}
            />
            <BatchBar
              checked={checked}
              rows={rows}
              batch={batch}
              setBatch={setBatch}
              run={runBatch}
              message={
                undo
                  ? locale === "zh-CN"
                    ? `${undo.count} 个问题${undo.action === "assign" ? "已分配给你" : "已完成"}`
                    : undo.count +
                      " issue" +
                      (undo.count === 1 ? "" : "s") +
                      " " +
                      (undo.action === "assign" ? "assigned to you" : "completed")
                  : undefined
              }
              restore={restoreBatch}
              dismiss={() => {
                setUndo(null)
                search.current?.focus()
              }}
            />
            <div className="relay-results">
              <IssueList
                filtered={filtered}
                batch={batch}
                toggle={toggle}
                start={start}
                rows={rows}
                selected={current?.id}
                order={order}
                open={open}
                reset={() => {
                  change(filtered ? view : "All issues")
                  search.current?.focus()
                }}
              />
            </div>
          </section>
          {current && (
            <IssueDetail
              favorite={() => favorite()}
              finish={() => finish()}
              edit={() => setEditing(true)}
              pin={() => {
                if (
                  selection === undefined &&
                  search.current?.getClientRects().length === 0 &&
                  root.current?.getClientRects().length
                )
                  select(current.id)
              }}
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
      <CommandPalette
        open={commands}
        onOpenChange={setCommands}
        className="relay-commands"
        title={t("Commands")}
        empty={t("No matching commands")}
        closeLabel={t("Close")}
        placeholder={t("Find an issue or run a command…")}
        items={
          commands
            ? [
                ...contextual.map((item) => ({
                  ...item,
                  group: batch
                    ? locale === "zh-CN"
                      ? `已选择 ${checked.length} 项`
                      : checked.length + " selected"
                    : t("Issue actions"),
                  shortcut: batch ? undefined : commandId,
                })),
                ...actions.map((item) => ({ ...item, group: t("Workspace") })),
                ...issues
                  .filter((issue) => issue.favorite)
                  .concat(issues.filter((issue) => !issue.favorite))
                  .map((issue) => ({
                    id: issue.id,
                    group: t(issue.favorite ? "Favorites" : "Issues"),
                    icon: <StatusMark status={issue.status} />,
                    label: issue.id + " · " + field(issue, "title"),
                    keywords: [issue.project, text(issue.project), issue.title],
                    onSelect: () => jump(issue),
                  })),
                ...views.map((name) => ({
                  id: name,
                  group: t("Go to"),
                  label: text(name),
                  keywords: [name],
                  onSelect: () => change(name),
                })),
              ]
            : []
        }
      />
      {editing && current && (
        <EditIssue
          issue={current}
          close={() => {
            focus.current = "details"
            setEditing(false)
          }}
          save={(next) => {
            update(next)
            focus.current = "details"
            setEditing(false)
          }}
        />
      )}
      <CreateIssue
        initial={initial}
        open={creating}
        view={view}
        close={() => setCreating(false)}
        create={create}
        returnTo={returnTo}
      />
    </div>
  )
}
