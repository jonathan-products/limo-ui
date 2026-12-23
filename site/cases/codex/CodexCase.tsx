import { Button, Drawer, FileTree, SearchField } from "@limo-ui/react"
import {
  Circle,
  CircleAlert,
  CircleCheck,
  GitBranch,
  GitPullRequest,
  Loader,
  Menu,
  Pause,
  PanelsTopLeft,
  PanelLeft,
  SquareCode,
} from "lucide-react"
import { type Dispatch, type SetStateAction, useEffect, useLayoutEffect, useRef, useState } from "react"
import { Action, Agent } from "./Agent"
import { useCaseCopy, issueCopy } from "./copy"
import { Comments, Review, type Note } from "./Review"
import { createJob, issues, transition, type Command, type Job, type Issue } from "./model"
import "./codex.css"
import "./review.css"

function newTask(issue: Issue, ready = false) {
  return {
    job: createJob(issue, ready),
    notes: [] as Note[],
    tree: false,
    path: issue.files[0].path,
    agent: !ready,
  }
}
type Task = ReturnType<typeof newTask>
type Tasks = Record<string, Task>
function initial() {
  return Object.fromEntries(issues.map((issue, i) => [issue.id, newTask(issue, i === 0)]))
}
const icons = {
  idle: Circle,
  running: Loader,
  paused: Pause,
  review: GitPullRequest,
  rejected: CircleAlert,
  failed: CircleAlert,
  passed: CircleCheck,
  testing: Loader,
}

function nextTask(issue: Issue, task: Task, command: Command) {
  if (command === "reset") return newTask(issue)
  const job = transition(issue, task.job, command)
  const reviewing = job.phase === "review" && !task.tree
  return {
    ...task,
    job,
    tree: command === "revise" ? false : task.tree,
    agent: reviewing ? false : command === "tick" ? task.agent : true,
  }
}
function useTasks() {
  const [all, setAll] = useState<Tasks>(initial)
  const [issue, choose] = useState(issues[0])
  const task = all[issue.id]
  function patch(changes: Partial<Task>) {
    setAll((prev) => ({ ...prev, [issue.id]: { ...prev[issue.id], ...changes } }))
  }
  function run(command: Command) {
    setAll((prev) => ({ ...prev, [issue.id]: nextTask(issue, prev[issue.id], command) }))
  }
  return { all, issue, choose, task, patch, run, setAll }
}

// A view change or a ticking sibling must never reset this task's deadline.
function TaskClock({
  item,
  job,
  setAll,
}: {
  item: Issue
  job: Job
  setAll: Dispatch<SetStateAction<Tasks>>
}) {
  useEffect(() => {
    if (job.phase !== "running" && job.phase !== "testing") return
    const timer = window.setTimeout(
      () =>
        setAll((prev) => {
          const current = prev[item.id]
          if (current.job !== job) return prev
          return { ...prev, [item.id]: nextTask(item, current, "tick") }
        }),
      job.phase === "testing" ? 1000 : 1200,
    )
    return () => window.clearTimeout(timer)
  }, [item, job, setAll])
  return null
}
type SidebarProps = {
  all: Tasks
  issue: Issue
  choose: (issue: Issue) => void
  jump: (path: string) => void
}
function TaskRow({
  item,
  job,
  active,
  choose,
}: {
  item: Issue
  job: Job
  active: boolean
  choose: () => void
}) {
  const { locale, m } = useCaseCopy()
  const Icon = icons[job.phase]
  return (
    <button
      className="pw-task"
      aria-current={active ? "true" : undefined}
      onClick={choose}
      data-phase={job.phase}
    >
      <Icon size={16} />
      <span>{issueCopy(item, locale).title}</span>
      <small>
        #{item.id} · {m[job.phase]}
      </small>
    </button>
  )
}
function Sidebar({ all, issue, choose, jump }: SidebarProps) {
  const { locale, m } = useCaseCopy()
  const [query, setQuery] = useState("")
  const matches = issues.filter((item) =>
    ("#" + item.id + " " + item.title + " " + issueCopy(item, locale).title + " " + item.branch)
      .toLowerCase()
      .includes(query.toLowerCase().trim()),
  )
  return (
    <div className="pw-side">
      <div className="pw-brand pw-flex">
        <span>
          <PanelsTopLeft size={18} />
        </span>
        Patchwork
      </div>
      <SearchField
        size="sm"
        aria-label={m.searchTasks}
        placeholder={m.searchTasks}
        clearLabel={m.clearSearch}
        value={query}
        onValueChange={setQuery}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.nativeEvent.isComposing && matches.length) choose(matches[0])
        }}
      />
      <nav aria-label={m.tasks}>
        <h2>
          {m.tasks} <small>{matches.length}</small>
        </h2>
        {matches.map((item) => (
          <TaskRow
            key={item.id}
            item={item}
            job={all[item.id].job}
            active={issue.id === item.id}
            choose={() => choose(item)}
          />
        ))}
        {!matches.length && <p role="status">{m.noTasks}</p>}
      </nav>
      <div className="pw-tree">
        <h2>
          {m.files} <small>{issue.files.length}</small>
        </h2>
        <FileTree
          key={issue.id}
          label={m.taskFiles}
          typeLabels={{ file: m.file, directory: m.folder }}
          selectedId={all[issue.id].path}
          defaultExpandedIds={["src", "tests"]}
          entries={issue.files.map(({ path }) => ({
            id: path.split("/")[0],
            name: path.split("/")[0],
            kind: "directory",
            children: [{ id: path, name: path.split("/")[1], kind: "file" }],
          }))}
          onItemActivate={(id) => {
            if (issue.files.some((file) => file.path === id)) jump(id)
          }}
        />
      </div>
      <footer>
        <span className="pw-flex">
          <SquareCode size={15} />
          {m.localSimulation}
        </span>
        {m.inspired}
      </footer>
    </div>
  )
}

export function CodexCase() {
  const { locale, m } = useCaseCopy()
  const { all, issue, choose, task, patch, run, setAll } = useTasks()
  const [drawer, showDrawer] = useState(false)
  const [collapsed, collapse] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const action = useRef<HTMLDivElement>(null)
  const { job, notes } = task
  const followAction = useRef(false)
  // On approval or retry, reveal the result above the mobile plan once.
  // Finishing a check must not undo a later scroll by the reviewer.
  useLayoutEffect(() => {
    if (job.phase !== "testing" || !root.current?.querySelector<HTMLElement>(".pw-tabs")?.offsetHeight)
      return
    const agent = root.current.querySelector<HTMLElement>(".pw-agent")
    if (agent) agent.scrollTop = 0
  }, [job.phase])
  // Keep keyboard focus on the next action only when the old one was removed.
  useLayoutEffect(() => {
    const node = action.current
    if (!node || !followAction.current) return
    if (document.activeElement === node || document.activeElement === document.body) {
      const next = node.querySelector<HTMLButtonElement>("button:not(:disabled)")
      ;(next ?? node).focus({ preventScroll: true })
    }
  }, [job.phase])
  function jump(path: string) {
    patch({ path, agent: false, tree: task.tree || job.step !== 3 })
    showDrawer(false)
    requestAnimationFrame(() => {
      const file = Array.from(root.current?.querySelectorAll<HTMLElement>(".pw-file") ?? []).find(
        (el) => el.dataset.path === path,
      )
      const heading = file?.querySelector("button")
      if (heading?.ariaExpanded === "false") heading.click()
      file?.scrollIntoView({ block: "start" })
    })
  }
  const sidebar = {
    issue,
    all,
    jump,
    choose: (item: Issue) => {
      choose(item)
      showDrawer(false)
    },
  }
  const session = {
    issue,
    job,
    run: (command: Command) => {
      followAction.current = true
      run(command)
      requestAnimationFrame(() => {
        const node = action.current
        if (node && !node.contains(document.activeElement) && document.activeElement === document.body)
          (node.querySelector<HTMLButtonElement>("button:not(:disabled)") ?? node).focus()
      })
    },
  }
  const review = { notes, update: (next: Note[]) => patch({ notes: next }) }
  return (
    <div
      ref={root}
      className="pw-case"
      onFocusCapture={(event) => {
        followAction.current = action.current?.contains(event.target) ?? false
      }}
      data-collapsed={collapsed}
      data-panel={task.agent ? "agent" : "files"}
    >
      {issues.map((item) => (
        <TaskClock key={item.id} item={item} job={all[item.id].job} setAll={setAll} />
      ))}
      <aside>
        <Sidebar {...sidebar} />
      </aside>
      <header className="pw-top pw-flex">
        <Button
          className="pw-desktop"
          variant="ghost"
          iconOnly
          aria-label={collapsed ? m.showSidebar : m.hideSidebar}
          onClick={() => collapse(!collapsed)}
        >
          <PanelLeft size={17} />
        </Button>
        <Drawer
          className="pw-drawer"
          title={m.workspace}
          closeLabel={m.close}
          side="left"
          open={drawer}
          onOpenChange={showDrawer}
          trigger={
            <Button className="pw-mobile" iconOnly variant="ghost" aria-label={m.openWorkspace}>
              <Menu size={18} />
            </Button>
          }
        >
          <Sidebar {...sidebar} />
        </Drawer>
        <strong className="pw-repo">orchard / store</strong>
        <span className="pw-branch pw-flex">
          <GitBranch size={14} />
          {issue.branch}
        </span>
        <span
          className="pw-mobile pw-mobile-id"
          role="group"
          aria-label={`orchard / store · ${m.task} #${issue.id} · ${issueCopy(issue, locale).title} · ${m.localDemo}`}
        >
          #{issue.id}
          <small>{m.localDemo}</small>
        </span>
        <div className="pw-end pw-flex">
          <Comments {...review} />
          <div className="pw-action" tabIndex={-1} ref={action}>
            <Action key={issue.id} {...session} openNotes={notes.filter((n) => !n.resolved).length} />
          </div>
        </div>
      </header>
      <div className="pw-tabs">
        <button aria-pressed={task.agent} onClick={() => patch({ agent: true })}>
          {m.agent}
        </button>
        <button aria-pressed={!task.agent} onClick={() => patch({ agent: false })}>
          {m.files} · {issue.files.length}
        </button>
        <small role="status">{m[job.phase]}</small>
      </div>
      <Agent key={issue.id} {...session} />
      <Review
        key={"files" + issue.id}
        {...session}
        {...review}
        tree={task.tree}
        setTree={(tree) => patch({ tree })}
        select={(path) => {
          if (task.path !== path) patch({ path })
        }}
      />
    </div>
  )
}
