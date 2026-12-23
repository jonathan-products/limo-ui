export const projects = ["Atlas mobile", "Studio web", "Relay API"] as const
export const views = ["All issues", "My issues", "Unassigned", ...projects] as const
export const statuses = ["In progress", "In review", "Todo", "Backlog", "Done"] as const
export const priorities = ["Urgent", "High", "Medium", "Low"] as const
export const orders = ["Status", "Priority", "Updated", "Newest"] as const
export const people = [
  { id: "mira", name: "Mira Chen", initials: "MC" },
  { id: "leo", name: "Leo Park", initials: "LP" },
  { id: "ada", name: "Ada Stone", initials: "AS" },
  { id: "sam", name: "Sam Cruz", initials: "SC" },
]
export const me = people[0]
export const owner = (id: string | null) => people.find((person) => person.id === id)
export type View = (typeof views)[number]
type Project = (typeof projects)[number]
type Status = (typeof statuses)[number]
type Priority = (typeof priorities)[number]
type Order = (typeof orders)[number]
export interface Properties {
  status: Status
  priority: Priority
  assignee: string | null
}
export interface Draft extends Properties {
  project: Project
  title: string
  description: string
}
interface Entry {
  title: string
  details?: string
  date: number
}
export interface Issue extends Draft {
  id: string
  history: readonly Entry[]
}
export const emptyFilters = { status: "", priority: "", assignee: "" }
export type Filters = typeof emptyFilters

export function belongs(issue: Issue, view: View) {
  if (view === "All issues") return true
  if (view === "My issues") return issue.assignee === me.id
  if (view === "Unassigned") return !issue.assignee
  return issue.project === view
}

export function results(issues: Issue[], view: View, query: string, filters: Filters, order: Order) {
  const term = query.trim().toLowerCase()
  const matches = issues.filter(
    (issue) =>
      belongs(issue, view) &&
      (!filters.status || issue.status === filters.status) &&
      (!filters.priority || issue.priority === filters.priority) &&
      (!filters.assignee || (issue.assignee ?? "none") === filters.assignee) &&
      [
        issue.id,
        issue.title,
        issue.description,
        issue.project,
        owner(issue.assignee)?.name ?? "Unassigned",
      ].some((field) => field.toLowerCase().includes(term)),
  )
  return [...matches].sort((a, b) => {
    if (order === "Status") return statuses.indexOf(a.status) - statuses.indexOf(b.status)
    if (order === "Priority") return priorities.indexOf(a.priority) - priorities.indexOf(b.priority)
    if (order === "Updated") return b.history[0].date - a.history[0].date
    return 0 // New issues are prepended.
  })
}

export function record(issue: Issue, change: Properties | string, date: number): Issue {
  const event = { date, title: "You commented" }
  if (typeof change === "string")
    return { ...issue, history: [{ ...event, details: change }, ...issue.history] }
  if (change.status !== issue.status)
    return {
      ...issue,
      ...change,
      history: [
        { date, title: `You moved this from ${issue.status} to ${change.status}` },
        ...issue.history,
      ],
    }
  if (change.priority !== issue.priority)
    return {
      ...issue,
      ...change,
      history: [
        { date, title: `You changed priority from ${issue.priority} to ${change.priority}` },
        ...issue.history,
      ],
    }
  if (change.assignee === issue.assignee) return issue
  const title = change.assignee
    ? `You assigned this to ${owner(change.assignee)?.name}`
    : "You removed the assignee"
  return { ...issue, ...change, history: [{ date, title }, ...issue.history] }
}

export function initialIssues(): Issue[] {
  const [mobile, web, api] = projects
  const now = Date.now()
  function seed(
    number: number,
    project: Project,
    status: Status,
    priority: Priority,
    assignee: string | null,
    title: string,
    description: string,
  ): Issue {
    const date = now - (129 - number) * 3600000
    const name = owner(assignee)?.name ?? "Sam Cruz"
    const created = { date: date - 86400000, title: "Ada Stone created the issue" }
    const history = [{ date, title: `${name} moved this to ${status}` }, created]
    return { id: `RLY-${number}`, project, status, priority, assignee, title, description, history }
  }
  return [
    seed(
      128,
      mobile,
      "In progress",
      "High",
      "mira",
      "Refine the offline sync flow",
      "Keep a local copy of edits while the device is offline. When the connection returns, sync pending changes in order and surface any conflicts.",
    ),
    seed(
      127,
      web,
      "In progress",
      "Urgent",
      "leo",
      "Fix flicker in the command menu",
      "Preserve the menu position when recent searches finish loading.",
    ),
    seed(
      126,
      api,
      "In progress",
      "Medium",
      "ada",
      "Add cursor pagination to events",
      "Return a next cursor with each page, including pages with filtered events.",
    ),
    seed(
      125,
      mobile,
      "In review",
      "High",
      "sam",
      "Polish onboarding transitions",
      "Keep the illustration anchored between steps and respect reduced motion.",
    ),
    seed(
      124,
      web,
      "In review",
      "Medium",
      "mira",
      "Update workspace invitations",
      "Show the workspace name and the invite expiry before joining.",
    ),
    seed(
      123,
      api,
      "Todo",
      "High",
      "leo",
      "Retry failed webhook deliveries",
      "Stop after five attempts and expose delivery history in the console.",
    ),
    seed(
      122,
      mobile,
      "Todo",
      "Medium",
      null,
      "Support deep links in notifications",
      "Open the relevant notebook when a mention is tapped.",
    ),
    seed(
      121,
      web,
      "Todo",
      "Low",
      "ada",
      "Tighten spacing in the editor",
      "Align the insertion menu with the text baseline.",
    ),
    seed(
      120,
      mobile,
      "Todo",
      "Medium",
      "sam",
      "Improve attachment previews",
      "Show a lightweight thumbnail before the full image loads.",
    ),
    seed(
      119,
      api,
      "Backlog",
      "Low",
      null,
      "Document export limits",
      "Include an example for a large workspace.",
    ),
    seed(
      118,
      web,
      "Backlog",
      "Medium",
      "mira",
      "Add custom keyboard shortcuts",
      "Flag duplicates before saving a new binding.",
    ),
    seed(
      117,
      mobile,
      "Backlog",
      "Low",
      null,
      "Explore compact widgets",
      "Prototype a two-row layout for pinned notes.",
    ),
    seed(
      116,
      web,
      "Done",
      "Medium",
      "leo",
      "Restore scroll position on return",
      "Return to the last open section after editing a note.",
    ),
    seed(
      115,
      api,
      "Done",
      "High",
      "ada",
      "Expose import progress",
      "Include processed and total counts for each import.",
    ),
    seed(
      114,
      mobile,
      "Done",
      "Low",
      "sam",
      "Refresh empty notebook copy",
      "Explain how to add a first page.",
    ),
  ]
}
