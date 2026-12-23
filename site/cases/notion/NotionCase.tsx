import { useLayoutEffect, useRef, useState } from "react"
import { AdaptiveHeight, Button, Drawer, DropdownMenu, SearchField, TreeView } from "@limo-ui/react"
import {
  AudioLines,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  CloudCheck,
  FilePenLine,
  History,
  Menu,
  MessagesSquare,
  Plus,
  Redo2,
  Route,
  Save,
  Sparkles,
  Undo2,
  Waves,
} from "lucide-react"
import { type Locale, useLocale } from "../../i18n"
import { BlockEditor, TaskDialog, type Proposal } from "./BlockEditor"
import { Cover } from "./Cover"
import { Discussion } from "./Discussion"
import {
  advance,
  blank,
  books,
  move,
  pages,
  plain,
  rewrite,
  taskName,
  team,
  type Action,
  type Block,
  type PageId,
} from "./model"
import { words, type Words } from "./words"
import "./notion.css"

const icons = { harbor: Waves, recordings: AudioLines, access: Route }
function Library({
  w,
  page,
  shelf,
  visit,
  query,
  search,
}: {
  w: Words
  page: PageId
  shelf: typeof books
  visit: (id: PageId, target?: string) => void
  query: string
  search: (q: string) => void
}) {
  const results = pages.filter((id) => w[id].toLowerCase().includes(query.trim().toLowerCase()))
  const tasks = pages.flatMap((id) =>
    shelf[id].present.flatMap((block) => (block.task ? [{ id, block: block.id, task: block.task }] : [])),
  )
  return (
    <div className="fn-library">
      <div className="fn-wordmark">
        <BookOpen size={19} />
        {w.studio}
      </div>
      <SearchField
        size="sm"
        value={query}
        aria-label={w.search}
        placeholder={w.search}
        onValueChange={search}
      />
      <h3>{w.library}</h3>
      <AdaptiveHeight>
        {results.length ? (
          <TreeView
            label={w.library}
            selectedId={page}
            onItemActivate={(id) => visit(id as PageId)}
            items={results.map((id) => {
              const Icon = icons[id]
              return { id, label: w[id], icon: <Icon size={16} /> }
            })}
          />
        ) : (
          <p role="status">{w.empty}</p>
        )}
      </AdaptiveHeight>
      <h3>
        {w.tasks}
        <span>
          {tasks.filter((item) => item.task.done).length} / {tasks.length}
        </span>
      </h3>
      <AdaptiveHeight>
        {!tasks.length && <p>{w.noTasks}</p>}
        {tasks.map(({ id, block, task }) => (
          <button
            className="fn-task"
            type="button"
            key={block}
            onClick={() => visit(id, block)}
            data-done={task.done}
          >
            {task.done ? <CheckCircle2 size={15} /> : <Circle size={15} />}
            <span>{taskName(task, w)}</span>
            <b title={task.owner}>{task.owner[0]}</b>
          </button>
        ))}
      </AdaptiveHeight>
      <small>{w.notice}</small>
    </div>
  )
}
function PageBar({
  w,
  book,
  version,
  ask,
  open,
  count,
}: {
  w: Words
  book: typeof books.harbor
  version: (action: Action) => void
  ask: () => void
  open: () => void
  count: number
}) {
  const draft = book.present !== book.saved
  return (
    <div className="fn-controls">
      <span>
        {draft ? <FilePenLine size={15} /> : <CloudCheck size={15} />}
        {draft ? w.draft : w.saved}
      </span>
      <Button
        aria-label={w.undo}
        title={w.undo}
        iconOnly
        size="sm"
        variant="ghost"
        disabled={!book.past.length}
        onClick={() => version("undo")}
      >
        <Undo2 />
      </Button>
      <Button
        aria-label={w.redo}
        title={w.redo}
        iconOnly
        size="sm"
        variant="ghost"
        disabled={!book.future.length}
        onClick={() => version("redo")}
      >
        <Redo2 />
      </Button>
      <DropdownMenu
        align="end"
        trigger={
          <Button aria-label={w.history} title={w.history} iconOnly size="sm" variant="ghost">
            <History />
          </Button>
        }
        items={[
          { id: "save", label: w.save, icon: <Save />, disabled: !draft },
          { id: "restore", label: w.restore, icon: <History />, disabled: !draft },
        ]}
        onSelect={(key) => version(key as Action)}
      />
      <Button
        aria-label={w.discussion + " · " + count + " " + (count === 1 ? w.openThread : w.openThreads)}
        title={w.discussion}
        size="sm"
        variant="ghost"
        onClick={open}
      >
        <MessagesSquare />
        {count}
      </Button>
      <Button className="fn-ai" aria-label={w.ai} size="sm" variant="secondary" onClick={ask}>
        <Sparkles />
        {w.ai}
      </Button>
    </div>
  )
}
function useSize() {
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1440)
  useLayoutEffect(() => {
    const root = frame.current!
    const measure = () => {
      if (root.clientWidth) setWidth(root.clientWidth)
    }
    measure()
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure)
      return () => window.removeEventListener("resize", measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])
  return { frame, small: width < 800, compact: width < 1140 }
}
export function NotionCase({ locale }: { locale?: Locale } = {}) {
  const language = useLocale()
  const w = words[locale ?? language.locale]
  const [shelf, setShelf] = useState(books)
  const [page, setPage] = useState<PageId>("harbor")
  const [selection, select] = useState({ harbor: "route", recordings: "mic", access: "ramp" })
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [drawer, setDrawer] = useState<"library" | "thread">()
  const [query, search] = useState("")
  const [proposal, preview] = useState<Proposal>()
  const [task, setTask] = useState<Block>()
  const [status, announce] = useState<keyof Words>()
  const serial = useRef(0)
  const { frame, small, compact } = useSize()
  useLayoutEffect(() => {
    if ((!small && drawer === "library") || (!compact && drawer === "thread")) setDrawer(undefined)
  }, [small, compact, drawer])
  const sheet = useRef<HTMLDivElement>(null)
  const comments = useRef<HTMLDivElement>(null)
  const book = shelf[page],
    blocks = book.present
  const current = blocks.find((item) => item.id === selection[page]) ?? blocks[0]
  const Icon = icons[page]
  const count = blocks.filter((item) => item.comments.length && !item.resolved).length
  function focus(id: string) {
    select((previous) => ({ ...previous, [page]: id }))
  }
  function find(id: string, selector = ".limo-edit-surface") {
    requestAnimationFrame(() => {
      const element = sheet.current?.querySelector<HTMLElement>('[data-block="' + id + '"] ' + selector)
      element?.focus({ preventScroll: true })
      const anchor = element?.closest(".fn-review") ?? element
      anchor?.scrollIntoView({ block: "nearest" })
    })
  }
  function visit(id: PageId, target?: string) {
    setDrawer(undefined)
    setPage(id)
    announce(undefined)
    preview(undefined)
    if (target) {
      select((previous) => ({ ...previous, [id]: target }))
      find(target)
    } else if (id !== page) {
      sheet.current!.scrollTop = 0
    }
  }
  function update(next: typeof book) {
    setShelf((previous) => ({ ...previous, [page]: next }))
  }
  function change(block: Block, patch: Partial<Block>, typing = false) {
    focus(block.id)
    update(
      advance(
        book,
        blocks.map((item) => (item === block ? { ...item, ...patch } : item)),
        typing ? block.id : undefined,
      ),
    )
    announce(patch.comments ? "posted" : undefined)
  }
  function version(kind: Action) {
    const next = advance(book, kind)
    if (book === next) return
    preview(undefined)
    update(next)
    announce(kind === "save" ? "version" : kind)
    if (!next.present.some((item) => item.id === current.id)) {
      focus(next.present[0].id)
      find(next.present[0].id)
    }
  }
  function discuss() {
    if (compact) setDrawer("thread")
    else
      requestAnimationFrame(() => {
        const panel = comments.current
        ;(panel?.querySelector("textarea") ?? panel?.querySelector("button"))?.focus()
      })
  }
  function insert(index: number) {
    const block = blank("new-" + ++serial.current)
    update(advance(book, [...blocks.slice(0, index + 1), block, ...blocks.slice(index + 1)]))
    focus(block.id)
    find(block.id)
    announce("added")
  }
  function act(block: Block, kind: string) {
    focus(block.id)
    if (kind === "insert") return insert(blocks.indexOf(block))
    if (kind === "task") return setTask(block)
    if (kind === "comment") return discuss()
    if (kind === "kind") return change(block, { kind: block.kind === "heading" ? "paragraph" : "heading" })
    if (kind === "up" || kind === "down") {
      const moved = move(blocks, block.id, kind === "up" ? -1 : 1)
      if (moved !== blocks) {
        update(advance(book, moved))
        announce("moved")
        find(block.id)
      }
      return
    }
    if (kind === "ai") {
      preview({ id: block.id, before: plain(block, w), runs: block.runs })
      find(block.id, ".fn-review button")
      return
    }
    if (
      kind === "accepted" &&
      proposal?.id === block.id &&
      proposal.runs === block.runs &&
      plain(block, w) === proposal.before
    ) {
      change(block, { runs: [{ text: rewrite(proposal.before) }] })
      announce("accepted")
    } else announce("rejected")
    preview(undefined)
    find(block.id)
  }
  const library = <Library {...{ page, w, shelf, visit, query, search }} />
  const threads = blocks.filter((item) => item.comments.length)
  function navigate(direction: number) {
    const index = threads.indexOf(current)
    const target = threads[(index + direction + threads.length) % threads.length]
    focus(target.id)
    sheet.current
      ?.querySelector<HTMLElement>('[data-block="' + target.id + '"]')
      ?.scrollIntoView({ block: "nearest" })
  }
  const thread = (
    <Discussion
      w={w}
      index={blocks.indexOf(current)}
      navigate={current.comments.length && threads.length > 1 ? navigate : undefined}
      block={current}
      draft={drafts[current.id] ?? ""}
      onDraft={(text) => setDrafts((previous) => ({ ...previous, [current.id]: text }))}
      change={(patch) => change(current, patch)}
      jump={() => {
        setDrawer(undefined)
        find(current.id)
      }}
    />
  )
  return (
    <div className="fn-case" ref={frame}>
      {!small && <aside>{library}</aside>}
      <div className="fn-work">
        <header>
          {small ? (
            <Button
              size="sm"
              iconOnly
              aria-label={w.library}
              variant="ghost"
              onClick={() => setDrawer("library")}
            >
              <Menu />
            </Button>
          ) : (
            <div className="fn-crumb">
              <BookOpen size={15} />
              {w.library}
              <ChevronRight size={14} />
              <strong>{w[page]}</strong>
            </div>
          )}
          <PageBar
            w={w}
            book={book}
            version={version}
            open={() => {
              const first = blocks.find((b) => b.comments.length && !b.resolved)
              if (first) focus(first.id)
              discuss()
            }}
            ask={() => act(current, "ai")}
            count={count}
          />
        </header>
        <div className="fn-panels">
          <div className="fn-page" ref={sheet}>
            <Cover />
            <article
              onKeyDown={(event) => {
                if (
                  event.nativeEvent.isComposing ||
                  !(event.ctrlKey || event.metaKey) ||
                  event.key.toLowerCase() !== "z"
                )
                  return
                event.preventDefault()
                version(event.shiftKey ? "redo" : "undo")
              }}
            >
              <div className="fn-title">
                <div className="fn-stamp">
                  <Icon size={32} />
                </div>
                <h2>{w[page]}</h2>
                <div className="fn-meta">
                  <span>{page === "harbor" ? w.inReview : w.ready}</span>
                  <b>N</b>
                  {team[0]}
                  <i />
                  {w.updated}
                  <span className="fn-page-type">
                    {page === "harbor" ? w.brief : page === "recordings" ? w.sheet : w.guide}
                  </span>
                </div>
              </div>
              <AdaptiveHeight>
                {blocks.map((block, index) => (
                  <BlockEditor
                    key={block.id}
                    {...{ block, index, w }}
                    total={blocks.length}
                    selected={block === current}
                    preview={proposal?.id === block.id ? proposal : undefined}
                    change={(patch, typing) => change(block, patch, typing)}
                    focus={() => focus(block.id)}
                    stop={() =>
                      setShelf((prev) => ({ ...prev, [page]: { ...prev[page], typing: undefined } }))
                    }
                    action={(kind) => act(block, kind)}
                  />
                ))}
              </AdaptiveHeight>
              <div className="fn-end">
                <Button size="sm" variant="ghost" onClick={() => insert(blocks.length - 1)}>
                  <Plus />
                  {w.add}
                </Button>
                <small>{w.tips}</small>
              </div>
            </article>
          </div>
          {!compact && (
            <aside ref={comments} className="fn-right">
              <h3>
                <MessagesSquare size={16} />
                {w.discussion}
                <span>
                  {count} {w.open}
                </span>
              </h3>
              {thread}
            </aside>
          )}
        </div>
        <footer className="fn-status">
          <span>
            {w.inspired} · {w.local}
          </span>
          <span role="status">{status ? w[status] : book.present === book.saved ? w.saved : w.draft}</span>
        </footer>
      </div>
      <Drawer
        className="fn-drawer"
        side="left"
        title={w.library}
        open={small && drawer === "library"}
        onOpenChange={(open) => {
          if (!open) setDrawer(undefined)
        }}
      >
        {library}
      </Drawer>
      <Drawer
        className="fn-drawer"
        title={w.discussion}
        open={compact && drawer === "thread"}
        onOpenChange={(open) => {
          if (!open) setDrawer(undefined)
        }}
      >
        {thread}
      </Drawer>
      {task && (
        <TaskDialog
          w={w}
          task={task.task}
          context={w.block + " " + (blocks.indexOf(task) + 1) + " · " + (plain(task, w) || w.write)}
          close={() => setTask(undefined)}
          save={(value) => {
            change(task, { task: value })
            setTask(undefined)
            find(task.id)
          }}
        />
      )}
    </div>
  )
}
