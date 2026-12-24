import { useEffect, useRef, useState } from "react"
import {
  Button,
  Dialog,
  DiffViewer,
  Drawer,
  FileTree,
  ResizablePanels,
  SearchField,
  type FileTreeEntry,
} from "@limo-ui/react"
import {
  Box,
  Braces,
  ChevronRight,
  Code2,
  FileCode2,
  Files,
  GitBranch,
  MessageSquare,
  PanelLeft,
  Play,
  RefreshCcw,
  ShieldCheck,
  X,
} from "lucide-react"
import { useLocale, type Locale } from "../../i18n"
import {
  boot,
  attach,
  relocate,
  ids,
  decide,
  finish,
  manual,
  plan,
  pending,
  type Notice,
  type Request,
  type Intent,
} from "./session"
import { files, initial, location, reference, target, type Docs, type Ref, type FileId } from "./model"
import { copy } from "./copy"
import { Assistant } from "./Assistant"
import { Editor } from "./Editor"
import "./parcel.css"

type Panel = "checks" | "review" | "closed"
function useParcel(locale: Locale) {
  const c = copy[locale]
  const [s, set] = useState(boot)
  const [job, start] = useState<Request | null>(null)
  const [file, select] = useState<FileId>("estimate")
  const [runs, log] = useState<Docs[]>([initial])
  const [panel, show] = useState<Panel>("checks")
  const [chat, talk] = useState(false)
  const [draft, write] = useState("")
  const [mode, change] = useState<"ask" | "agent">("ask")
  const [inline, edit] = useState<Ref | null>(null)
  const [instruction, instruct] = useState("")
  const [snapshot, inspect] = useState<Ref | null>(null)
  const [checkpoint, confirm] = useState<Docs | null>(null)
  const [query, search] = useState("")
  const [drawer, expand] = useState(false)
  const [cursor, move] = useState<Ref>(() => reference(initial, "estimate", 0, 0))
  const positions = useRef<
    Partial<Record<FileId, { start: number; end: number; top: number; left: number }>>
  >({})
  const [jumpTo, seek] = useState<(Ref & { restore: boolean }) | null>(null)
  const focusComposer = useRef(false)
  const input = useRef<HTMLTextAreaElement>(null)
  const [expanded, tree] = useState<readonly string[]>(["src", "spec"])
  const notify = (notice: Notice | null) => set((a) => ({ ...a, notice }))
  function open(id: FileId, range?: Ref, generated = false) {
    if (!generated && job?.origin === "inline") cancel()
    talk(false)
    expand(false)
    select(id)
    edit(null)
    const pos = positions.current[id]
    const next = range ?? reference(s.docs, id, pos?.start ?? 0, pos?.end ?? 0)
    move(next)
    seek({ ...next, restore: !range })
  }
  function jump(ref: Ref) {
    if (ref.source !== s.docs[ref.file]) inspect(ref)
    else open(ref.file, ref)
  }
  function request(intent: Intent, selection?: Ref, prompt?: string, origin: Request["origin"] = "quick") {
    if (job) return
    if (intent !== "ask" && pending(s)) {
      notify("pending")
      show("review")
      talk(false)
      return
    }
    start(plan(s, intent, selection, prompt, origin))
    notify(null)
  }
  function quick(intent: Intent) {
    if (intent === "ask") {
      change("ask")
      talk(true)
      write(c.askPrompt)
      input.current?.focus()
      return
    }
    const scope =
      intent === "weekend" ? target(s.docs) : reference(s.docs, intent === "month" ? "calendar" : "tests")
    request(intent, scope)
  }
  function cancel() {
    start(null)
    notify("stopped")
  }
  function bind(ref: Ref) {
    set((a) => ({ ...a, refs: attach(a.refs, ref), notice: null }))
  }
  function refresh() {
    set((a) => ({
      ...a,
      refs: a.refs.map((r) => relocate(a.docs, r) ?? r),
      notice: a.refs.some((r) => !relocate(a.docs, r)) ? "reselect" : null,
    }))
  }
  function restore() {
    if (!checkpoint) return
    start(null)
    set((a) => ({
      ...a,
      docs: checkpoint,
      refs: [target(checkpoint), reference(checkpoint, "calendar")],
      review: undefined,
      notice: "restored",
    }))
    show("checks")
    edit(null)
    confirm(null)
    talk(false)
    positions.current = {}
    select("estimate")
    move(reference(checkpoint, "estimate", 0, 0))
  }
  function run() {
    log((list) => [...list, s.docs])
    show("checks")
    talk(false)
  }
  function setCode(text: string) {
    set((a) => manual(a, file, text))
    if (panel === "review") show("checks")
    if (inline) edit(null)
  }
  function onDecide(id: string, d: "accepted" | "rejected" | "pending") {
    set((a) => decide(a, id, d))
  }
  function complete(r: Request) {
    const next = finish(s, r)
    set(next)
    if (!next.notice) {
      if (r.origin === "chat" && r.prompt === draft) write("")
      if (r.intent !== "ask" && next.review) {
        const p = next.review.patches[0]
        open(p.file, reference(next.docs, p.file, p.start, p.start + p.before.length), true)
        show("review")
      }
    }
    start(null)
  }
  const latest = useRef(complete)
  latest.current = complete
  useEffect(() => {
    if (!job) return
    const timer = window.setTimeout(() => latest.current(job), 1050)
    return () => window.clearTimeout(timer)
  }, [job])
  return {
    c,
    s,
    set,
    notify,
    file,
    open,
    job,
    request,
    cancel,
    quick,
    runs,
    panel,
    show,
    run,
    chat,
    talk,
    draft,
    write,
    mode,
    change,
    inline,
    edit,
    instruction,
    instruct,
    snapshot,
    inspect,
    checkpoint,
    confirm,
    restore,
    query,
    search,
    drawer,
    expand,
    cursor,
    move,
    positions,
    jumpTo,
    seek,
    jump,
    input,
    focusComposer,
    expanded,
    tree,
    bind,
    refresh,
    setCode,
    onDecide,
  }
}
export type Parcel = ReturnType<typeof useParcel>

function Explorer({ p }: { p: Parcel }) {
  const { c, s } = p
  const children = (dir: string): FileTreeEntry[] =>
    ids
      .filter((id) => files[id].startsWith(dir + "/") && files[id].includes(p.query.trim().toLowerCase()))
      .map((id) => ({ kind: "file", name: files[id].split("/")[1], id }))
  const entries: FileTreeEntry[] = [
    { kind: "directory" as const, id: "src", name: "src", children: children("src") },
    { kind: "directory" as const, id: "spec", name: "tests", children: children("tests") },
  ].filter((x) => x.children.length)
  const modified = ids.filter((id) => s.docs[id] !== initial[id])
  return (
    <div className="pc-explorer">
      <div className="pc-row pc-section">
        <Files size={15} />
        {c.files}
      </div>
      <SearchField
        aria-label={c.search}
        placeholder={c.search}
        value={p.query}
        onValueChange={p.search}
        clearLabel={c.clear}
      />
      {entries.length ? (
        <FileTree
          entries={entries}
          label={c.files}
          selectedId={p.file}
          expandedIds={p.query ? entries.map((x) => x.id) : p.expanded}
          onExpandedChange={p.tree}
          onSelectedChange={(id, { entry }) => {
            if (entry.kind === "file") p.open(id as FileId)
          }}
        />
      ) : (
        <p>{c.noFiles}</p>
      )}
      <div className="pc-section pc-row">
        <Braces size={15} />
        {c.source}
      </div>
      {ids.map((id) => (
        <button
          key={id}
          className="pc-plain pc-symbol"
          onClick={() => p.jump(id === "estimate" ? target(s.docs) : reference(s.docs, id))}
        >
          <span>{id === "tests" ? "it" : "ƒ"}</span>
          {id === "tests" ? "estimate.test" : id === "calendar" ? "dateKey" : "estimate"}
        </button>
      ))}
      {modified.length > 0 && (
        <>
          <div className="pc-section pc-row">
            <GitBranch size={14} />
            {c.edited} · {modified.length}
          </div>
          {modified.map((id) => (
            <button key={id} className="pc-plain" onClick={() => p.open(id)}>
              <FileCode2 size={14} />
              {files[id].split("/")[1]}
            </button>
          ))}
        </>
      )}
    </div>
  )
}

function Overlays({ p }: { p: Parcel }) {
  const { c, s, checkpoint, snapshot } = p
  return (
    <>
      <Dialog
        open={!!snapshot}
        title={snapshot ? location(snapshot) : c.snapshot}
        onOpenChange={(v) => {
          if (!v) p.inspect(null)
        }}
        description={c.staleRef}
        className="pc-modal"
      >
        {snapshot && (
          <DiffViewer label={c.snapshot} before={snapshot.source} after={s.docs[snapshot.file]} />
        )}
        <Button
          onClick={() => {
            p.inspect(null)
            if (snapshot) p.open(snapshot.file)
          }}
        >
          {c.live}
        </Button>
      </Dialog>
      <Dialog
        open={!!checkpoint}
        title={c.reset}
        onOpenChange={(v) => {
          if (!v) p.confirm(null)
        }}
        description={c.warning}
        className="pc-modal"
        footer={
          <>
            <Button variant="secondary" onClick={() => p.confirm(null)}>
              {c.cancel}
            </Button>
            <Button onClick={p.restore}>{c.confirm}</Button>
          </>
        }
      >
        {checkpoint &&
          ids
            .filter((id) => s.docs[id] !== checkpoint[id])
            .map((id) => (
              <div key={id}>
                <strong>{files[id]}</strong>
                <DiffViewer label={files[id]} before={s.docs[id]} after={checkpoint[id]} />
              </div>
            ))}
      </Dialog>
    </>
  )
}
function NoticeBar({ p }: { p: Parcel }) {
  const { c, s, job } = p
  if (!s.notice && !job) return null
  return (
    <div className="pc-notice pc-row" role="status">
      <span>{job ? (job.intent === "ask" ? c.running : c.writing) : s.notice && c[s.notice]}</span>
      {job ? (
        <Button size="sm" variant="secondary" onClick={p.cancel}>
          {c.stop}
        </Button>
      ) : (
        <>
          {s.notice === "missing" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                p.set((a) => ({
                  ...a,
                  refs: attach(attach(a.refs, target(a.docs)), reference(a.docs, "calendar")),
                  notice: null,
                }))
              }
            >
              {c.attachAll}
            </Button>
          )}
          {s.notice === "stale" && (
            <Button size="sm" variant="secondary" onClick={p.refresh}>
              {c.refresh}
            </Button>
          )}
          <Button variant="ghost" size="sm" iconOnly aria-label={c.close} onClick={() => p.notify(null)}>
            <X size={15} />
          </Button>
        </>
      )}
    </div>
  )
}

function Body({ p }: { p: Parcel }) {
  const [width, size] = useState(() => (typeof window === "undefined" ? 1280 : window.innerWidth))
  const [hide, fold] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const { c } = p
  useEffect(() => {
    if (!root.current || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(([e]) => {
      if (e.contentRect.width) size(e.contentRect.width)
    })
    ro.observe(root.current)
    return () => ro.disconnect()
  }, [])
  const mobile = width < 900,
    wide = width >= 1170,
    rail = wide && !hide
  const [split, adjust] = useState(66)
  const desk = width - (rail ? 212 : 0)
  return (
    <div className="pc-ide" ref={root}>
      <div className="pc-row pc-head">
        {wide ? (
          <Button
            size="sm"
            iconOnly
            variant="ghost"
            aria-label={c.showFiles}
            aria-pressed={rail}
            onClick={() => fold(!hide)}
          >
            <PanelLeft size={17} />
          </Button>
        ) : (
          <Drawer
            title={c.files}
            open={p.drawer}
            onOpenChange={p.expand}
            side="left"
            className="pc-drawer"
            trigger={
              <Button iconOnly size="sm" variant="ghost" aria-label={c.showFiles}>
                <PanelLeft size={18} />
              </Button>
            }
          >
            <Explorer p={p} />
          </Drawer>
        )}
        <span className="pc-logo">
          <Box size={16} />
        </span>
        <strong>Parcel</strong>
        <span className="pc-desktop pc-row">
          <ChevronRight size={13} />
          {c.project}
        </span>
        <div className="pc-spacer" />
        {mobile && (
          <div className="pc-mode">
            {[false, true].map((chat) => (
              <button
                className="pc-plain"
                key={String(chat)}
                aria-pressed={p.chat === chat}
                onClick={() => p.talk(chat)}
              >
                {chat ? <MessageSquare size={14} /> : <Code2 size={15} />}
                {chat ? c.agent : c.code}
              </button>
            ))}
          </div>
        )}
        <Button size="sm" variant="secondary" className="pc-run" aria-label={c.run} onClick={p.run}>
          <Play size={13} fill="currentColor" />
          <span>{c.run}</span>
        </Button>
      </div>
      <NoticeBar p={p} />
      <div className="pc-work">
        {rail && <Explorer p={p} />}
        {mobile ? (
          p.chat ? (
            <Assistant p={p} />
          ) : (
            <Editor p={p} />
          )
        ) : (
          <ResizablePanels
            label={c.resize}
            size={split}
            min={Math.ceil(44000 / desk)}
            max={100 - Math.ceil(32200 / desk)}
            onSizeChange={adjust}
            primary={<Editor p={p} />}
            secondary={<Assistant p={p} />}
          />
        )}
      </div>
      <footer className="pc-row pc-foot">
        <GitBranch size={13} />
        main
        <span className="pc-desktop">TypeScript</span>
        <span className="pc-desktop">UTF-8</span>
        {ids.some((id) => initial[id] !== p.s.docs[id]) && (
          <button className="pc-plain" disabled={!!p.job} onClick={() => p.confirm(initial)}>
            <RefreshCcw size={12} />
            {c.reset}
          </button>
        )}
        <div className="pc-spacer" />
        <span className="pc-desktop">{c.inspired} ·</span>
        <ShieldCheck size={13} />
        {c.local}
      </footer>
      <Overlays p={p} />
    </div>
  )
}
export function CursorCase({ locale }: { locale?: Locale } = {}) {
  const site = useLocale()
  const parcel = useParcel(locale ?? site.locale)
  return <Body p={parcel} />
}
