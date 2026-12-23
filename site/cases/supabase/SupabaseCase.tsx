import { useRef, useState } from "react"
import { Button, SearchField, type DataSort } from "@limo-ui/react"
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CodeXml,
  Database,
  Eye,
  FolderOpen,
  GitBranch,
  Globe2,
  Layers,
  LayoutList,
  Plus,
  ShieldCheck,
  Table2,
  Undo2,
  UserRound,
  X,
} from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import { copy, type Copy } from "./copy"
import { initial, roles, states, visible, commit, undo, newIssue, type Role, type Issue } from "./store"
import { samples, execute, type Result } from "./query"
import { Rows } from "./Rows"
import { RowEditor } from "./RowEditor"
import { Policies } from "./Policies"
import { SqlPane } from "./SqlPane"
import "./grove.css"
import "./workbench.css"

const tabs = { table: Table2, sql: CodeXml, policies: ShieldCheck }
type Page = keyof typeof tabs
const views = { everything: LayoutList, mine: UserRound, published: Globe2, backlog: FolderOpen }
type View = keyof typeof views
const viewIds = Object.keys(views) as View[]
function byView(rows: readonly Issue[], role: Role, view: View) {
  return rows.filter(
    (r) =>
      view === "everything" ||
      (view === "mine" && r.owner === role) ||
      (view === "published" && r.scope === "public") ||
      (view === "backlog" && r.status === "open"),
  )
}
const info = (role: Role, team: boolean, t: Copy) =>
  role === "postgres" ? t.adminInfo : role === "anon" ? t.visitorInfo : team ? t.memberInfo : t.strictInfo

type Navigation = {
  t: Copy
  page: Page
  navigate: (page: Page) => void
  role: Role
  team: boolean
  all: readonly Issue[]
  view: View
  show: (view: View) => void
}
function Sidebar({ t, page, navigate, role, team, all, view, show }: Navigation) {
  return (
    <aside className="gv-side">
      <nav aria-label={t.db}>
        {(Object.keys(tabs) as Page[]).map((key) => {
          const Icon = tabs[key]
          return (
            <button
              type="button"
              key={key}
              aria-current={page === key ? "page" : undefined}
              onClick={() => navigate(key)}
            >
              <Icon size={16} />
              {t[key]}
            </button>
          )
        })}
      </nav>
      <div className="gv-views">
        <h2>{t.views}</h2>
        {viewIds.map((key) => {
          const Icon = views[key]
          return (
            <button
              type="button"
              key={key}
              aria-pressed={page === "table" && view === key}
              onClick={() => show(key)}
            >
              <Icon size={15} />
              {t[key]}
              <span>{byView(all, role, key).length}</span>
            </button>
          )
        })}
      </div>
      <div className="gv-side-info">
        <span className="gv-row">
          <Eye size={15} />
          {t.previewAs} <strong>{t[role]}</strong>
        </span>
        <p>{info(role, team, t)}</p>
        <button type="button" onClick={() => navigate("policies")}>
          <ShieldCheck size={14} />
          {t.access}
          <ArrowUpRight size={13} />
        </button>
      </div>
    </aside>
  )
}
type TableProps = Navigation & {
  total: number
  search: string
  setSearch: (s: string) => void
  status: string
  filter: (s: string) => void
  sort: DataSort | null
  setSort: (s: DataSort) => void
  open: (row: Issue, origin: HTMLElement) => void
  selected?: string
}
function TablePanel(props: TableProps) {
  const {
    t,
    total,
    all,
    role,
    view,
    show,
    open,
    search,
    setSearch,
    status,
    filter,
    sort,
    setSort,
    selected,
    navigate,
  } = props
  const query = search.trim().toLowerCase()
  const field = useRef<HTMLInputElement>(null)
  const rows = byView(all, role, view).filter(
    (r) =>
      (!status || r.status === status) &&
      [r.title, r.id, r.owner].some((s) => s.toLowerCase().includes(query)),
  )
  return (
    <section className="gv-table">
      <div className="gv-row gv-actions">
        <select
          className="gv-mobile"
          aria-label={t.savedView}
          value={view}
          onChange={(e) => show(e.target.value as View)}
        >
          {viewIds.map((key) => (
            <option key={key} value={key}>
              {t[key]}
            </option>
          ))}
        </select>
        <SearchField
          size="sm"
          ref={field}
          aria-label={t.search}
          clearLabel={t.clear}
          placeholder={t.search}
          value={search}
          onValueChange={setSearch}
        />
        <select aria-label={t.filter} value={status} onChange={(e) => filter(e.target.value)}>
          <option value="">{t.allStates}</option>
          {states.map((s) => (
            <option value={s} key={s}>
              {t[s]}
            </option>
          ))}
        </select>
        <Button size="sm" variant="ghost" className="gv-sql-link" onClick={() => navigate("sql")}>
          <CodeXml size={15} />
          {t.viewSQL}
        </Button>
        {role === "anon" ? (
          <small title={t.insertDenied}>{t.readonly}</small>
        ) : (
          <Button size="sm" className="gv-primary" onClick={(e) => open(newIssue(role), e.currentTarget)}>
            <Plus size={15} />
            {t.insert}
          </Button>
        )}
      </div>
      {rows.length ? (
        <Rows t={t} role={role} open={open} rows={rows} selected={selected} sort={sort} onSort={setSort} />
      ) : (
        <div className="gv-empty">
          <Table2 size={26} />
          <strong>{t.noMatch}</strong>
          <p>{t.noData}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              show("everything")
              field.current?.focus()
            }}
          >
            {t.reset}
          </Button>
        </div>
      )}
      <div className="gv-row gv-foot" role="status">
        {rows.length !== all.length && <strong>{t.rows(rows.length)} · </strong>}
        <span>
          {all.length} / {total} {t.visible}
        </span>
        <code>public.issues</code>
      </div>
    </section>
  )
}
type Message = "reverted" | "saved" | "created" | "policySaved"

export function SupabaseCase({ locale: override }: { locale?: Locale } = {}) {
  const site = useLocale()
  const locale = override ?? site.locale
  const t = copy[locale]
  const [store, setStore] = useState(initial)
  const [page, navigate] = useState<Page>("table")
  const [view, setView] = useState<View>("everything")
  const [role, setRole] = useState<Role>("mira")
  const [team, setTeam] = useState(true)
  const [draft, preview] = useState(true)
  const [search, setSearch] = useState("")
  const [status, filter] = useState("")
  const [sort, setSort] = useState<DataSort | null>(null)
  const [editor, edit] = useState<{ row: Issue; open: boolean; key: number }>()
  const heading = useRef<HTMLHeadingElement>(null)
  const closeEditor = () => edit((value) => (value ? { ...value, open: false } : value))
  const origin = useRef<HTMLElement | null>(null)
  const [message, notify] = useState<Message>()
  const [sql, write] = useState<string>(samples.all)
  const [result, setResult] = useState<Result>()
  const all = visible(store.rows, role, team)
  const last = store.last?.actor === role ? store.last : undefined
  function switchRole(next: Role) {
    setRole(next)
    setResult(undefined)
    notify(undefined)
    edit(undefined)
  }
  function show(next: View) {
    navigate("table")
    setView(next)
    setSearch("")
    filter("")
  }
  function save(row: Issue) {
    const next = commit(store, role, row)
    if (store === next) return
    setStore(next)
    setResult(undefined)
    notify(row.id ? "saved" : "created")
    closeEditor()
  }
  function change(sql: string) {
    write(sql)
    setResult(undefined)
  }
  const returnTo = {
    get current() {
      return origin.current?.isConnected ? origin.current : heading.current
    },
  }
  const nav = { t, page, navigate, role, team, all, view, show }
  const Icon = tabs[page]
  return (
    <div className="gv-case" lang={locale}>
      <div className="gv-top gv-row">
        <span className="gv-logo">
          <Layers size={18} />
        </span>
        <strong>Grove</strong>
        <ChevronRight size={14} />
        <span className="gv-row">
          <Database size={15} />
          beacon
        </span>
        <span className="gv-env gv-row">
          <GitBranch size={13} />
          main
        </span>
        <small>
          {t.inspired} · {t.local}
        </small>
        <label className="gv-role gv-row">
          <UserRound size={15} />
          <span>{t.role}</span>
          <span className="gv-mobile-role" aria-hidden>
            {t[role]} · {role === "mira" || role === "sol" ? t.member : role}
          </span>
          <select aria-label={t.role} value={role} onChange={(e) => switchRole(e.target.value as Role)}>
            {roles.map((key) => (
              <option key={key} value={key}>
                {t[key]} · {key === "mira" || key === "sol" ? "authenticated" : key}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Sidebar {...nav} />
      <div className="gv-main">
        <div className="gv-row gv-heading">
          <Icon size={17} />
          <span>public</span>
          <ChevronRight size={14} />
          <h1 tabIndex={-1} ref={heading}>
            issues
          </h1>
          <span className="gv-path">{page === "table" ? t[view] : t[page]}</span>
          <Button variant="ghost" size="sm" className="gv-rls" onClick={() => navigate("policies")}>
            <ShieldCheck size={15} />
            {t.rls}
          </Button>
        </div>
        {(message || last) && (
          <div className="gv-notice gv-row">
            {message && (
              <span role="status" className="gv-row">
                <Check size={14} />
                {t[message]}
              </span>
            )}
            {last && (
              <>
                <code>#{last.after.id}</code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStore(undo(store, role))
                    setResult(undefined)
                    notify("reverted")
                    heading.current?.focus()
                  }}
                >
                  <Undo2 size={14} />
                  {t.undo}
                </Button>
              </>
            )}
            {message && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={t.dismiss}
                onClick={() => {
                  notify(undefined)
                  heading.current?.focus()
                }}
              >
                <X size={15} />
              </Button>
            )}
          </div>
        )}
        {page === "table" && (
          <TablePanel
            {...nav}
            search={search}
            setSearch={setSearch}
            status={status}
            filter={filter}
            sort={sort}
            setSort={setSort}
            total={store.rows.length}
            selected={editor?.open ? editor.row.id : last?.after.id}
            open={(row, from) => {
              origin.current = from
              edit((prev) => ({ row, open: true, key: (prev?.key ?? 0) + 1 }))
            }}
          />
        )}
        {page === "sql" && (
          <SqlPane
            t={t}
            sql={sql}
            result={result}
            change={change}
            run={(query) => {
              write(query)
              setResult(execute(query, store.rows, role, team))
            }}
          />
        )}
        {page === "policies" && (
          <Policies
            t={t}
            rows={store.rows}
            role={role}
            team={team}
            draft={draft}
            preview={preview}
            apply={() => {
              setTeam(draft)
              setResult(undefined)
              notify("policySaved")
            }}
            view={(key) => {
              switchRole(key)
              show("everything")
              heading.current?.focus()
            }}
          />
        )}
      </div>
      {editor && (
        <RowEditor
          row={editor.row}
          open={editor.open}
          key={editor.key}
          team={team}
          role={role}
          t={t}
          origin={returnTo}
          close={closeEditor}
          save={save}
        />
      )}
    </div>
  )
}
