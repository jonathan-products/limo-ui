import { issueTitle, say, statement, type Locale } from "./words"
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
import { current, initial, keyOf, lanes, owner, projects, reduce, team } from "./dispatch"
import "./multica.css"

const pages = ["Dispatch", "Reviews", "Agents", "Run log"] as const
type Page = (typeof pages)[number]
const symbols = [Columns3, CheckCheck, Users, History]
type Navigate = (page: Page, project?: string) => void

function Navigation({
  locale,
  desk,
  send,
  page,
  project,
  navigate,
}: Workspace & { page: Page; project: string; navigate: Navigate }) {
  const t = (v: string) => say(locale, v)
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
      <nav ref={nav} aria-label={t("Workspace")}>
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
              {t(name)}
              {name === "Reviews" && (
                <span aria-hidden>{desk.runs.filter((r) => r.state === "Review").length}</span>
              )}
            </button>
          )
        })}
        <h3>{t("Projects")}</h3>
        {projects.map((p) => (
          <button
            type="button"
            key={p}
            aria-current={p === project ? "page" : undefined}
            className="td-project"
            data-project={p}
            onClick={() => navigate("Dispatch", p)}
          >
            {t(p)}
          </button>
        ))}
      </nav>
      <h3>{t("Runtimes")}</h3>
      {team.map((a) => {
        const offline = desk.offline.includes(a.name)
        const busy = desk.runs.some((r) => r.agent === a.name && r.state === "Running")
        const label = t(offline ? "Connect" : "Disconnect") + " " + a.host
        return (
          <button
            key={a.name}
            type="button"
            title={label}
            onClick={() => send({ type: "power", agent: a.name })}
          >
            <span className="limo-visually-hidden">{label} </span>
            <Face name={a.name} />
            <span>
              {a.name} <small>{a.host}</small>
            </span>
            <span className="td-signal" data-offline={offline}>
              {t(offline ? "Offline" : busy ? "Busy" : "Idle")}
            </span>
          </button>
        )
      })}
      <div className="td-footer">
        <RadioTower size={15} />
        {t("Local simulation")}
        <small>{t("Multica-inspired · Fictional team")}</small>
      </div>
    </div>
  )
}

function Create({
  locale,
  project,
  create,
}: {
  locale: Locale
  project: string
  create: (title: string, project: string, to: string) => void
}) {
  const t = (v: string) => say(locale, v)
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [area, setArea] = useState("")
  const [agent, setAgent] = useState(lanes[0])
  const field = useRef<HTMLInputElement>(null)
  const target = area || project || projects[0]
  return (
    <Dialog
      className="td-panel"
      closeLabel={t("Close")}
      title={t("New issue")}
      trigger={
        <Button size="sm">
          <Plus size={15} />
          {t("New issue")}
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
        <Field label={t("Issue title")}>
          <Input
            ref={field}
            maxLength={120}
            placeholder={t("What needs a plan?")}
            value={title}
            onValueChange={setTitle}
          />
        </Field>
        <label className="td-field">
          {t("Project")}
          <Select
            aria-label={t("Project")}
            value={target}
            options={options(projects, locale)}
            onValueChange={setArea}
          />
        </label>
        <label className="td-field">
          {t("Assign agent")}
          <Select
            aria-label={t("Assign agent")}
            value={agent}
            options={[...options([lanes[0]], locale), ...agentOptions]}
            onValueChange={setAgent}
          />
        </label>
        <Button type="submit" disabled={!title.trim()}>
          {t("Create issue")}
        </Button>
      </form>
    </Dialog>
  )
}

export function MulticaCase({ locale = "en" }: { locale?: Locale } = {}) {
  const t = (v: string) => say(locale, v)
  const [desk, send] = useReducer(reduce, initial)
  const [page, setPage] = useState<Page>("Dispatch")
  const [project, setProject] = useState("")
  const [query, setQuery] = useState("")
  const [menu, setMenu] = useState(false)
  const [selected, select] = useState<Selection>({ issue: initial.issues[0].id })
  const [open, setOpen] = useState(false)
  const [notice, announce] = useState("")
  const [lane, setLane] = useState("All agents")
  useEffect(() => {
    if (!notice) return
    const timeout = setTimeout(() => announce(""), 2600)
    return () => clearTimeout(timeout)
  }, [notice])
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
    setLane("All agents")
    setPage(next)
    setProject(p)
    setMenu(false)
    setQuery("")
    announce("")
    if (scroller.current) scroller.current.scrollTop = 0
  }
  const space: Workspace = {
    locale,
    desk,
    send(action) {
      if (action.type === "move" && lane !== "All agents") setLane(action.to)
      announce("")
      send(action)
    },
    inspect(issue, run) {
      if (!open) origin.current = document.activeElement as HTMLElement
      select({ issue, run: current(desk, issue)?.id === run ? undefined : run })
      setOpen(true)
    },
  }
  const nav = <Navigation {...space} page={page} project={project} navigate={navigate} />
  const matched = desk.issues.filter(
    (i) =>
      current(desk, i.id)?.state !== "Approved" &&
      (!project || project === i.project) &&
      [i.title, issueTitle("zh-CN", i), keyOf(i.id), i.project, say("zh-CN", i.project)]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const issues = matched.filter((i) => lane === "All agents" || owner(desk, i.id) === lane)
  const filters = ["All agents", ...lanes].map((value) => ({
    value,
    label: (
      <span className="td-filter">
        {t(value)}
        {value !== "All agents" && (
          <small>
            {matched.filter((i) => owner(desk, i.id) === value).length}
            {desk.offline.includes(value) ? " · " + t("Offline") : ""}
          </small>
        )}
      </span>
    ),
  }))
  const PageView = page === "Agents" ? Agents : page === "Reviews" ? Reviews : Log
  return (
    <div ref={root} lang={locale} className="td-case">
      <AppShell skipLabel={t("Skip to content")} contentAs="section" navigation={nav}>
        <header className="td-top">
          <Drawer
            closeLabel={t("Close")}
            side="left"
            title={t("Workspace")}
            open={menu}
            onOpenChange={setMenu}
            className="td-panel td-menu"
            trigger={
              <Button variant="ghost" className="td-burger" iconOnly aria-label={t("Open navigation")}>
                <Menu size={18} />
              </Button>
            }
          >
            {nav}
          </Drawer>
          <span className="td-path">
            <Shapes size={16} />
            {t("Workspace")}
            <ChevronRight size={14} />
          </span>
          <strong>{t(project || page)}</strong>
          <span className="td-local">{t("Local simulation")}</span>
          <Create
            locale={locale}
            project={project}
            create={(value, p, to) => {
              navigate("Dispatch", project && p === project ? p : "")
              send({ type: "new", title: value, project: p, to })
              announce(keyOf(desk.issues[0].id + 1))
            }}
          />
        </header>
        <div className="td-scroll" ref={scroller}>
          <div className="td-head">
            <div>
              <h2 tabIndex={-1} ref={title}>
                {t(page === "Dispatch" ? project || "Dispatch board" : page)}
              </h2>
              <span role="status">
                {notice
                  ? statement(locale, "created", notice)
                  : page === "Dispatch"
                    ? statement(locale, "active", issues.length, live)
                    : page === "Agents"
                      ? t("One concurrent run per runtime")
                      : page === "Run log"
                        ? statement(locale, "count", desk.runs.length)
                        : t("Team deliverables")}
              </span>
            </div>
            {page === "Dispatch" && (
              <div className="td-tools">
                <SearchField
                  clearLabel={t("Clear search")}
                  size="sm"
                  aria-label={t("Search issues")}
                  placeholder={t("Search issues")}
                  value={query}
                  onValueChange={(value) => {
                    setQuery(value)
                    announce("")
                  }}
                />
                <Select
                  size="sm"
                  aria-label={t("Filter by agent")}
                  options={filters}
                  value={lane}
                  onValueChange={(value) => {
                    setLane(value)
                    announce("")
                  }}
                />
              </div>
            )}
          </div>
          {page === "Dispatch" ? (
            <Board
              {...space}
              issues={issues}
              lane={lane}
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
    </div>
  )
}
