import { AdaptiveHeight, Button, Dialog, DiffViewer, Segmented, Textarea } from "@limo-ui/react"
import { useId, useRef, useState, type KeyboardEvent } from "react"
import { Check, ChevronDown, FileCode2, MessageSquare, MessageSquarePlus, Undo2 } from "lucide-react"
import type { Session } from "./Agent"
import { proposal, type Issue } from "./model"

type File = Issue["files"][number]
type Line = {
  path: string
  revision: number
  row: number
  side: "Old" | "New"
  number: string
  code: string
}
export type Note = Line & { body: string; resolved: boolean }
type Notes = { notes: Note[]; update: (next: Note[]) => void }

export function stats(file: File, revision: number) {
  const before = file.before.split("\n"),
    after = proposal(file, revision).split("\n")
  // The fixtures replace one contiguous block per file.
  let start = 0,
    end = 0
  while (start < before.length && before[start] === after[start]) start++
  while (end < Math.min(before.length, after.length) - start && before.at(-end - 1) === after.at(-end - 1))
    end++
  return { added: after.length - start - end, removed: before.length - start - end }
}
function Counts({ files, revision }: { files: File[]; revision: number }) {
  const all = files.map((file) => stats(file, revision))
  return (
    <span className="pw-counts">
      <span>+{all.reduce((n, x) => n + x.added, 0)}</span>
      <span>−{all.reduce((n, x) => n + x.removed, 0)}</span>
    </span>
  )
}
function Quote({ line }: { line: Line }) {
  return (
    <div className="pw-quote">
      <small>
        v{line.revision} · {line.path} · {line.side} line {line.number}
      </small>
      <pre>{line.code || "Blank line"}</pre>
    </div>
  )
}
export function Comments({ notes, update }: Notes) {
  const count = notes.filter((n) => !n.resolved).length
  return (
    <Dialog
      title="Review comments"
      className="pw-modal"
      trigger={
        <Button
          size="sm"
          variant="ghost"
          aria-label={"Comments, " + count + " open"}
          title="Review comments"
        >
          <MessageSquare size={16} />
          {count}
        </Button>
      }
    >
      {!notes.length && <p>No comments yet. Select a line in Changes to leave a review note.</p>}
      {notes.map((note, i) => (
        <div className="pw-note" key={i}>
          <Quote line={note} />
          <p>{note.body}</p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() =>
              update(notes.map((n, index) => (i === index ? { ...n, resolved: !n.resolved } : n)))
            }
          >
            {note.resolved ? <Undo2 size={14} /> : <Check size={14} />}
            {note.resolved ? "Reopen" : "Resolve"}
          </Button>
        </div>
      ))}
    </Dialog>
  )
}

type DiffProps = Notes & { file: File; revision: number }
function useLines({ file, revision }: DiffProps) {
  const root = useRef<HTMLDivElement>(null)
  const [cursor, setCursor] = useState(0)
  const [line, setLine] = useState<Line>()
  function select(row: HTMLTableRowElement) {
    const number = row.cells[1].textContent
    setCursor(row.sectionRowIndex)
    setLine({
      path: file.path,
      revision,
      row: row.sectionRowIndex,
      side: number ? "New" : "Old",
      number: number || row.cells[0].textContent || "",
      code: row.querySelector("code")?.textContent ?? "",
    })
  }
  function open() {
    const row = root.current?.querySelectorAll("tbody tr")[cursor]
    if (row instanceof HTMLTableRowElement) select(row)
  }
  function navigate(event: KeyboardEvent) {
    const rows = root.current!.querySelectorAll("tbody tr")
    if (event.key === "Enter") {
      event.preventDefault()
      open()
      return
    }
    if (!["ArrowDown", "ArrowUp"].includes(event.key)) return
    event.preventDefault()
    const next = Math.min(rows.length - 1, Math.max(0, cursor + (event.key === "ArrowDown" ? 1 : -1)))
    setCursor(next)
    rows[next]?.scrollIntoView({ block: "nearest" })
  }
  return { root, cursor, line, setLine, open, navigate, select }
}

function AnnotatedDiff(props: DiffProps) {
  const { file, revision, notes, update } = props
  const { root, cursor, line, setLine, open, navigate, select } = useLines(props)
  const [draft, setDraft] = useState("")
  const field = useRef<HTMLTextAreaElement>(null)
  const scope = useId()
  const rows = notes.filter((n) => n.path === file.path && n.revision === revision && !n.resolved)
  const rowSelector = (i: number) =>
    '[data-diff="' + scope + '"]:focus-within tbody tr:nth-child(' + (i + 1) + ")"
  function close() {
    setLine(undefined)
    setDraft("")
  }
  const focus = useRef<HTMLDivElement>(null)
  return (
    <>
      <div
        ref={root}
        className="pw-diff"
        data-diff={scope}
        onKeyDown={navigate}
        onClick={(event) => {
          const row = (event.target as Element).closest("tr[data-change]")
          if (row instanceof HTMLTableRowElement && !window.getSelection()?.toString()) select(row)
        }}
      >
        <style>
          {rowSelector(cursor) +
            " {outline:2px solid var(--limo-ring);outline-offset:-2px}" +
            rows
              .map(
                (n) =>
                  rowSelector(n.row).replace(":focus-within", "") +
                  " td:first-child{box-shadow:inset 4px 0 var(--limo-ring)}",
              )
              .join("")}
        </style>
        <DiffViewer
          label={"Changes in " + file.path}
          before={file.before}
          after={proposal(file, revision)}
        />
      </div>
      <div className="pw-diff-foot pw-flex" tabIndex={-1} ref={focus}>
        <span aria-live="polite">Row {cursor + 1}</span>
        <span className="pw-keys">↑ ↓ navigate · Enter to comment</span>
        <Button size="sm" variant="ghost" className="pw-end" onClick={open}>
          <MessageSquarePlus size={14} />
          Comment
        </Button>
      </div>
      <Dialog
        className="pw-modal"
        open={!!line}
        onOpenChange={(value) => {
          if (!value) close()
        }}
        finalFocus={focus}
        initialFocus={field}
        title="Line comment"
      >
        {line && <Quote line={line} />}
        {rows
          .filter((n) => n.row === cursor)
          .map((n, i) => (
            <p key={i}>{n.body}</p>
          ))}
        <Textarea
          ref={field}
          aria-label="Comment"
          placeholder="Leave a local review note…"
          maxLength={1200}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="pw-flex pw-end">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button
            disabled={!draft.trim()}
            onClick={() => {
              if (line) update([...notes, { ...line, body: draft.trim(), resolved: false }])
              close()
            }}
          >
            Add comment
          </Button>
        </div>
      </Dialog>
    </>
  )
}

type ReviewProps = Session &
  Notes & { tree: boolean; setTree: (tree: boolean) => void; path: string; select: (path: string) => void }
function FilePanel(props: ReviewProps & { file: File }) {
  const { file, job, tree, select } = props
  const [expanded, setExpanded] = useState(true)
  return (
    <section
      className="pw-file"
      data-path={file.path}
      onFocus={() => select(file.path)}
      onPointerDown={() => select(file.path)}
    >
      <button
        className="pw-file-title pw-flex"
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <ChevronDown size={15} />
        <FileCode2 size={16} />
        <span>{file.path}</span>
        {!tree && <Counts files={[file]} revision={job.revision} />}
      </button>
      <AdaptiveHeight>
        {expanded &&
          (tree ? (
            <pre tabIndex={0} aria-label={file.path}>
              {job.tree[file.path]}
            </pre>
          ) : (
            <AnnotatedDiff {...props} revision={job.revision} />
          ))}
      </AdaptiveHeight>
    </section>
  )
}

export function Review(props: ReviewProps) {
  const { issue, job, tree, setTree } = props
  return (
    <section className="pw-review" aria-label="File review">
      <div className="pw-review-head pw-flex">
        <Segmented
          aria-label="File view"
          value={tree ? "tree" : "diff"}
          onValueChange={(value) => setTree(value === "tree")}
          options={[
            { label: "Changes", value: "diff" },
            { label: "Working tree", value: "tree" },
          ]}
        />
        {tree ? (
          <small className="pw-end">
            {job.step === 3 && job.phase !== "review" && job.phase !== "rejected" ? "Applied" : "Original"}
          </small>
        ) : (
          job.step === 3 && <Counts files={issue.files} revision={job.revision} />
        )}
      </div>
      <div className="pw-scroll" key={String(tree) + job.revision}>
        {!tree && job.step !== 3 ? (
          <div className="pw-empty">
            <FileCode2 size={32} />
            <h3>No patch yet</h3>
            <p>
              {job.phase === "idle"
                ? "Start the agent or inspect the working tree."
                : "Changes appear here when the plan is complete."}
            </p>
            <Button variant="secondary" onClick={() => setTree(true)}>
              View working tree
            </Button>
          </div>
        ) : (
          issue.files.map((file) => <FilePanel key={file.path} {...props} file={file} />)
        )}
      </div>
    </section>
  )
}
