import { useEffect, useReducer, useRef, useState } from "react"
import {
  AppShell,
  Button,
  Dialog,
  Drawer,
  Field,
  Input,
  SearchField,
  Select,
  useRowSelection,
} from "@limo-ui/react"
import {
  Boxes,
  CheckCheck,
  ChevronRight,
  Columns3,
  History,
  Menu,
  Plus,
  RadioTower,
  Shapes,
  Users,
} from "lucide-react"
import { Board, Face, agentOptions, options, type Workspace } from "./Board"
import { Inspector, type Selection } from "./Inspector"
import { Agents, Log, Reviews } from "./Team"
import { current, initial, keyOf, lanes, projects, reduce, team } from "./dispatch"
import "./multica.css"

const pages = ["Dispatch", "Reviews", "Agents", "Run log"] as const
type Page = (typeof pages)[number]
const symbols = [Columns3, CheckCheck, Users, History]
type Navigate = (page: Page, project?: string) => void

function Navigation({
  desk,
  send,
  page,
  project,
  navigate,
}: Workspace & { page: Page; project: string; navigate: Navigate }) {
  const nav = useRef<HTMLElement>(null)
  useRowSelection(nav, "[aria-current=page]", project || page, pages)
  return (
    <div className="td-nav">
      <strong className="td-brand">
        <span>
          <Boxes size={20} />
        </span>
        Tandem
      </strong>
      <nav ref={nav} aria-label="Workspace">
        {pages.map((name, i) => {
          const Icon = symbols[i]
          return (
            <button
              key={name}
              type="button"
              aria-current={!project && name === page ? "page" : undefined}
              onClick={() => navigate(name)}
            >
              <Icon size={16} />
              {name}
              {name === "Reviews" && (
                <span aria-hidden>{desk.runs.filter((r) => r.state === "Review").length}</span>
              )}
            </button>
          )
        })}
        <h3>Projects</h3>
        {projects.map((p) => (
          <button
            type="button"
            key={p}
            aria-current={p === project ? "page" : undefined}
            className="td-project"
            data-project={p}
            onClick={() => navigate("Dispatch", p)}
          >
            {p}
          </button>
        ))}
      </nav>
      <h3>Runtimes</h3>
      {team.map((a) => {
        const offline = desk.offline.includes(a.name)
        const busy = desk.runs.some((r) => r.agent === a.name && r.state === "Running")
        const label = (offline ? "Connect " : "Disconnect ") + a.host
        return (
          <button
            key={a.name}
            type="button"
            aria-label={label}
            title={label}
            onClick={() => send({ type: "power", agent: a.name })}
          >
            <Face name={a.name} />
            <span>
              {a.name}
              <small>{a.host}</small>
            </span>
            <span className="td-signal" data-offline={offline}>
              {offline ? "Offline" : busy ? "Busy" : "Idle"}
            </span>
          </button>
        )
      })}
      <div className="td-footer">
        <RadioTower size={15} />
        Local simulation<small>Multica-inspired · Fictional team</small>
      </div>
    </div>
  )
}

function Create({
  project,
  create,
}: {
  project: string
  create: (title: string, project: string, to: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [area, setArea] = useState("")
  const [agent, setAgent] = useState(lanes[0])
  const field = useRef<HTMLInputElement>(null)
  const target = area || project || projects[0]
  return (
    <Dialog
      className="td-panel"
      title="New issue"
      trigger={
        <Button size="sm">
          <Plus size={15} />
          New issue
        </Button>
      }
      open={open}
      onOpenChange={setOpen}
      initialFocus={field}
    >
      <form
        className="td-detail"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim() || title.length > 120) return
          create(title, target, agent)
          setOpen(false)
          setTitle("")
          setArea("")
          setAgent(lanes[0])
        }}
      >
        <Field label="Issue title">
          <Input
            ref={field}
            maxLength={120}
            placeholder="What needs a plan?"
            value={title}
            onValueChange={setTitle}
          />
        </Field>
        <label className="td-field">
          Project
          <Select aria-label="Project" value={target} options={options(projects)} onValueChange={setArea} />
        </label>
        <label className="td-field">
          Assign agent
          <Select
            aria-label="Assign agent"
            value={agent}
            options={[...options([lanes[0]]), ...agentOptions]}
            onValueChange={setAgent}
          />
        </label>
        <Button type="submit" disabled={!title.trim()}>
          Create issue
        </Button>
      </form>
    </Dialog>
  )
}

export function MulticaCase() {
  const [desk, send] = useReducer(reduce, initial)
  const [page, setPage] = useState<Page>("Dispatch")
  const [project, setProject] = useState("")
  const [query, setQuery] = useState("")
  const [menu, setMenu] = useState(false)
  const [selected, select] = useState<Selection>()
  const [open, setOpen] = useState(false)
  const [notice, announce] = useState("")
  const origin = useRef<HTMLElement | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const live = desk.runs.filter((r) => r.state === "Running").length
  useEffect(() => {
    if (!live) return
    const clock = setInterval(() => send({ type: "tick" }), 1000)
    return () => clearInterval(clock)
  }, [!!live])
  const navigate: Navigate = (next, p = "") => {
    setPage(next)
    setProject(p)
    setMenu(false)
    setQuery("")
    announce("")
    if (scroller.current) scroller.current.scrollTop = 0
  }
  const space: Workspace = {
    desk,
    send,
    inspect(issue, run) {
      if (!open) origin.current = document.activeElement as HTMLElement
      select({ issue, run: current(desk, issue)?.id === run ? undefined : run })
      setOpen(true)
    },
  }
  const nav = <Navigation {...space} page={page} project={project} navigate={navigate} />
  const issues = desk.issues.filter(
    (i) =>
      current(desk, i.id)?.state !== "Approved" &&
      (!project || project === i.project) &&
      [i.title, keyOf(i.id), i.project].join(" ").toLowerCase().includes(query.trim().toLowerCase()),
  )
  const PageView = page === "Agents" ? Agents : page === "Reviews" ? Reviews : Log
  return (
    <div ref={root} className="td-case">
      <AppShell contentAs="section" navigation={nav}>
        <header className="td-top">
          <Drawer
            side="left"
            title="Workspace"
            open={menu}
            onOpenChange={setMenu}
            className="td-panel td-menu"
            trigger={
              <Button variant="ghost" className="td-burger" iconOnly aria-label="Open navigation">
                <Menu size={18} />
              </Button>
            }
          >
            {nav}
          </Drawer>
          <span className="td-path">
            <Shapes size={16} />
            Workspace
            <ChevronRight size={14} />
          </span>
          <strong>{project || page}</strong>
          <span className="td-local">Local simulation</span>
          <Create
            project={project}
            create={(value, p, to) => {
              navigate("Dispatch", project && p === project ? p : "")
              send({ type: "new", title: value, project: p, to })
              announce(keyOf(desk.issues[0].id + 1) + " created · " + to)
            }}
          />
        </header>
        <div className="td-scroll" ref={scroller}>
          <div className="td-head">
            <div>
              <h2 tabIndex={-1} ref={title}>
                {page === "Dispatch" ? project || "Dispatch board" : page}
              </h2>
              <span role="status">
                {notice ||
                  (page === "Dispatch"
                    ? issues.length + " open · " + live + " running across the team"
                    : page === "Agents"
                      ? "One concurrent run per runtime"
                      : page === "Run log"
                        ? "All projects · " + desk.runs.length + " runs"
                        : "Team deliverables")}
              </span>
            </div>
            {page === "Dispatch" && (
              <SearchField
                size="sm"
                aria-label="Search issues"
                placeholder="Search issues"
                value={query}
                onValueChange={(value) => {
                  setQuery(value)
                  announce("")
                }}
              />
            )}
          </div>
          {page === "Dispatch" ? (
            <Board
              {...space}
              issues={issues}
              clear={() => {
                navigate("Dispatch")
                title.current?.focus()
              }}
            />
          ) : (
            <div className="td-view">
              <PageView {...space} />
            </div>
          )}
        </div>
      </AppShell>
      {selected && (
        <Inspector
          {...space}
          selected={selected}
          open={open}
          finalFocus={origin}
          close={() => {
            if (!origin.current?.isConnected || origin.current === document.body)
              origin.current =
                root.current?.querySelector('[data-ticket="' + selected.issue + '"]') ?? title.current
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}
