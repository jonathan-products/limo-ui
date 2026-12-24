import {
  AdaptiveHeight,
  Button,
  DiffViewer,
  ModelPicker,
  SearchField,
  Segmented,
  ToolSelector,
  TreeView,
  type TreeViewItem,
} from "@limo-ui/react"
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  CirclePause,
  FileCode2,
  GitFork,
  MessageSquare,
  Plus,
  ShieldQuestion,
  X,
} from "lucide-react"
import { type Copy, nameOf, status } from "./copy"
import {
  allTools,
  checkRanking,
  code,
  file,
  rank,
  revision,
  type Action,
  type Model,
  type Session,
  type Tool,
} from "./session"

export type Controls = { s: Session; t: Copy; act: (action: Action) => void }
type Nav = Omit<Controls, "act"> & {
  list: Session[]
  select: (id: string) => void
  add: () => void
  q: string
  filter: (v: string) => void
  expanded: string[]
  expand: (v: string[]) => void
}
function matches(s: Session, t: Copy, q: string) {
  return [nameOf(s, t), s.model, status(s, t)].join(" ").toLowerCase().includes(q.trim().toLowerCase())
}
function items({ list, q, t }: Pick<Nav, "list" | "q" | "t">, parent?: string): TreeViewItem[] {
  return list
    .filter((s) => s.parent === parent)
    .flatMap((s) => {
      const label = nameOf(s, t)
      const children = items({ list, q, t }, s.id)
      if (!children.length && !matches(s, t, q)) return []
      const Icon = s.active?.paused
        ? CirclePause
        : s.active?.phase === "ask"
          ? ShieldQuestion
          : s.turns.at(-1)?.phase === "failed"
            ? CircleAlert
            : s.parent
              ? GitFork
              : MessageSquare
      return [
        {
          id: s.id,
          label,
          description: s.model + " · " + status(s, t),
          icon: (
            <>
              <Icon size={15} className={Icon === CircleAlert ? "sb-error" : undefined} />
              <span className="sb-meta">
                {s.model} · {status(s, t)}
              </span>
            </>
          ),
          children,
        },
      ]
    })
}
export function Navigation(props: Nav) {
  const { s, t, list, q, filter, add, select, expanded, expand } = props
  const nodes = items(props)
  return (
    <div className="sb-nav">
      <Button size="sm" variant="secondary" onClick={add}>
        <Plus size={16} />
        {t.new}
      </Button>
      <SearchField
        aria-label={t.filter}
        size="sm"
        placeholder={t.filter}
        value={q}
        onValueChange={filter}
      />
      <div className="sb-eyebrow">
        {t.sessions}
        <span>{q.trim() ? list.filter((item) => matches(item, t, q)).length : list.length}</span>
      </div>
      <AdaptiveHeight>
        {nodes.length ? (
          <TreeView
            label={t.sessions}
            items={nodes}
            selectedId={s.id}
            onItemActivate={select}
            expandedIds={expanded}
            onExpandedChange={expand}
          />
        ) : (
          <p role="status">{t.noResults}</p>
        )}
      </AdaptiveHeight>
      <div className="sb-note">
        <span>
          <i />
          {t.local}
        </span>
        {t.notice}
        <small>{t.inspired}</small>
      </div>
    </div>
  )
}
export function Preferences({ s, t, act }: Controls) {
  return (
    <div className="sb-settings">
      <ModelPicker
        label={t.model}
        models={[
          { id: "Atlas", label: "Atlas" },
          { id: "Swift", label: "Swift" },
          { id: "Nova", label: "Nova", provider: t.unavailable, disabled: true },
        ]}
        value={s.model}
        onValueChange={(value) => act({ type: "model", value: value as Model })}
      />
      <p>
        {t.atlas} {t.swift}
      </p>
      <ToolSelector
        label={t.tools}
        tools={allTools.map((id) => ({
          id,
          label: t[id],
          detail: { read: file, search: "rank.test.ts", edit: file, test: "test rank" }[id],
        }))}
        value={[...s.tools]}
        onValueChange={(value) => act({ type: "tools", value: value as Tool[] })}
      />
      <p>{t.scope}</p>
    </div>
  )
}
type Compare = {
  parent?: Session
  compare: boolean
  onCompare: (value: boolean) => void
  select: (id: string) => void
}
export function Inspector({ s, t, parent, compare, onCompare, select }: Omit<Controls, "act"> & Compare) {
  const now = revision(s)
  const before = parent && compare ? revision(parent) : "base"
  const rows = rank(now)
  const target = rank("Atlas")
  const testing = s.active?.phase === "test"
  const last = [...s.turns]
    .reverse()
    .find((r) => r.phase === "passed" || r.phase === "failed" || (r.stoppedAt === "test" && !r.unchanged))
  const checked = !testing && last?.file === now && last.stoppedAt !== "test"
  const result = checkRanking(now)
  return (
    <div className="sb-inspector">
      {parent && (
        <div className="sb-parent">
          <div className="sb-line">
            <GitFork size={15} />
            {nameOf(parent, t)} · #{s.origin}
            <Button
              variant="ghost"
              iconOnly
              aria-label={t.goParent}
              title={t.goParent}
              size="sm"
              onClick={() => select(parent.id)}
            >
              <ArrowUpRight size={16} />
            </Button>
          </div>
          <Segmented
            aria-label={t.compare}
            value={compare ? "parent" : "base"}
            options={[
              { value: "base", label: t.original },
              { value: "parent", label: t.parent },
            ]}
            onValueChange={(v) => onCompare(v === "parent")}
          />
        </div>
      )}
      <div className="sb-eyebrow">{now === before ? t.file : t.changed}</div>
      <div className="sb-line sb-file">
        <FileCode2 size={16} />
        {file}
        {now !== before && (
          <span className="sb-count">
            +{code[now].split("\n").filter((x) => !code[before].split("\n").includes(x)).length}{" "}
            <b>−{code[before].split("\n").filter((x) => !code[now].split("\n").includes(x)).length}</b>
          </span>
        )}
      </div>
      <AdaptiveHeight>
        {before === now ? (
          <p className="sb-muted">{compare && parent && before !== "base" ? t.same : t.noEdit}</p>
        ) : (
          <DiffViewer before={code[before]} after={code[now]} label={t.changes + " · " + file} />
        )}
      </AdaptiveHeight>
      <div className="sb-eyebrow">{t.sample}</div>
      <table className="sb-sample" aria-label={t.sample}>
        <thead>
          <tr>
            <th aria-label={t.position}>#</th>
            <th>{t.actual}</th>
            <th>{t.score}</th>
            <th>{t.expected}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ sku, score }, i) => (
            <tr key={sku}>
              <td>{i + 1}</td>
              <td>{sku}</td>
              <td>{score}</td>
              <td>
                {target[i].sku}{" "}
                {sku === target[i].sku ? (
                  <Check size={13} aria-label={t.ok} />
                ) : (
                  <X className="sb-error" size={13} aria-label={t.fail} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sb-eyebrow">{t.results}</div>
      <AdaptiveHeight>
        {checked ? (
          [t.copy, t.tie].map((label, i) => {
            const valid = i === 0 ? result.copied : result.stable
            return (
              <div key={i} className="sb-line sb-result">
                {label}
                <span className={valid ? "sb-ok" : "sb-error"}>
                  {valid ? <Check size={14} /> : <X size={14} />}
                  {valid ? t.ok : t.fail}
                </span>
              </div>
            )
          })
        ) : (
          <span className="sb-muted">{testing ? status(s, t) : t.pending}</span>
        )}
      </AdaptiveHeight>
    </div>
  )
}
