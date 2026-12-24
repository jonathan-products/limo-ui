import { AdaptiveHeight, Button, Dialog, DiffViewer, Segmented, Textarea } from "@limo-ui/react"
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { Check, ChevronDown, FileCode2, MessageSquare, MessageSquarePlus, Undo2 } from "lucide-react"
import { useCaseCopy } from "./copy"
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
function lineIndent(code: string) {
  return code.length - code.trimStart().length + "ch"
}
function Quote({ line }: { line: Line }) {
  const { locale, m } = useCaseCopy()
  const indent = lineIndent(line.code)
  return (
    <div className="pw-quote">
      <small>
        v{line.revision} · {line.path} ·{" "}
        {locale === "en"
          ? line.side + " line " + line.number
          : (line.side === "Old" ? "旧版第 " : "新版第 ") + line.number + " 行"}
      </small>
      <pre dir="ltr" style={{ paddingInlineStart: indent, textIndent: "-" + indent }}>
        {line.code || m.blankLine}
      </pre>
    </div>
  )
}
export function Comments({ notes, update }: Notes) {
  const { locale, m } = useCaseCopy()
  const count = notes.filter((n) => !n.resolved).length
  return (
    <Dialog
      title={m.reviewComments}
      className="pw-modal"
      closeLabel={m.close}
      trigger={
        <Button
          size="sm"
          variant="ghost"
          aria-label={locale === "en" ? "Comments, " + count + " open" : `评论，${count} 条未解决`}
          title={m.reviewComments}
        >
          <MessageSquare size={16} />
          {count}
        </Button>
      }
    >
      {!notes.length && <p>{m.noComments}</p>}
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
            {note.resolved ? m.reopen : m.resolve}
          </Button>
        </div>
      ))}
    </Dialog>
  )
}

type DiffProps = Notes & { file: File; revision: number }
function lineTarget(row: HTMLTableRowElement): Pick<Line, "side" | "number" | "code"> {
  const next = row.cells[1].textContent
  return {
    side: next ? "New" : "Old",
    number: next || row.cells[0].textContent || "",
    code: row.querySelector("code")?.textContent ?? "",
  }
}
function useLines({ file, revision }: DiffProps) {
  const { locale } = useCaseCopy()
  const root = useRef<HTMLDivElement>(null)
  const focus = useRef<HTMLElement>(null)
  const [cursor, setCursor] = useState(0)
  const [line, setLine] = useState<Line>()
  // Keep the shared viewer's line numbers and selectable text intact across soft wraps.
  useLayoutEffect(() => {
    for (const row of root.current?.querySelectorAll<HTMLTableRowElement>("tbody tr[data-change]") ?? []) {
      const { side, number, code } = lineTarget(row)
      row.title =
        locale === "en"
          ? `Comment on ${side.toLowerCase()} line ${number}`
          : `为${side === "Old" ? "旧版" : "新版"}第 ${number} 行添加评论`
      row.style.setProperty("--pw-indent", lineIndent(code))
    }
  }, [file, revision, locale])
  function select(row: HTMLTableRowElement) {
    focus.current = row.closest<HTMLElement>('[role="region"]')
    setCursor(row.sectionRowIndex)
    setLine({
      path: file.path,
      revision,
      row: row.sectionRowIndex,
      ...lineTarget(row),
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
  return { root, cursor, line, setLine, open, navigate, select, focus }
}

// Highlight text ranges without modifying the shared diff or copying its line algorithm.
function useSyntax(root: React.RefObject<HTMLDivElement | null>, scope: string) {
  const key = "pw-" + scope.replace(/[^a-z0-9]/gi, "")
  const keyword = key + "-keyword",
    literal = key + "-literal",
    member = key + "-member"
  useEffect(() => {
    if (typeof Highlight === "undefined" || !CSS.highlights) return
    const groups = [new Highlight(), new Highlight(), new Highlight()]
    const pattern =
      /(\b(?:function|import|export|from|type|const|let|return|for|of)\b)|("[^"]*"|\b(?:null|number|boolean|string|true|false|\d+)\b)|(\b\w+(?=\())/g
    for (const code of root.current?.querySelectorAll("code") ?? []) {
      const text = code.firstChild
      if (!text) continue
      for (const match of (text.textContent ?? "").matchAll(pattern)) {
        const range = new Range()
        range.setStart(text, match.index)
        range.setEnd(text, match.index + match[0].length)
        groups[match[1] ? 0 : match[2] ? 1 : 2].add(range)
      }
    }
    const names = [keyword, literal, member]
    names.forEach((name, index) => CSS.highlights.set(name, groups[index]))
    return () => names.forEach((name) => CSS.highlights.delete(name))
  }, [root, keyword, literal, member])
  return `@media(forced-colors:none){
 .pw-diff ::highlight(${keyword}){color:light-dark(#8c315d,#ff9cbb)}
 .pw-diff ::highlight(${literal}){color:light-dark(#085398,#9bceff)}
 .pw-diff ::highlight(${member}){color:light-dark(#5934a1,#cbb8ff)}}`
}

function AnnotatedDiff(props: DiffProps) {
  const { locale, m } = useCaseCopy()
  const { file, revision, notes, update } = props
  const { root, cursor, line, setLine, open, navigate, select, focus } = useLines(props)
  const [draft, setDraft] = useState("")
  const field = useRef<HTMLTextAreaElement>(null)
  const scope = useId()
  const syntax = useSyntax(root, scope)
  const rows = notes.filter((n) => n.path === file.path && n.revision === revision && !n.resolved)
  const rowSelector = (i: number, active = false) =>
    '[data-diff="' + scope + '"]' + (active ? ":focus-within" : "") + " tbody tr:nth-child(" + (i + 1) + ")"
  function close() {
    setLine(undefined)
    setDraft("")
  }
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
          {syntax +
            rowSelector(cursor, true) +
            " {outline:2px solid var(--limo-ring);outline-offset:-2px}" +
            rows
              .map((n) => rowSelector(n.row) + " td:first-child{box-shadow:inset 4px 0 var(--limo-ring)}")
              .join("")}
        </style>
        <DiffViewer
          label={locale === "en" ? "Changes in " + file.path : file.path + " 中的变更"}
          before={file.before}
          after={proposal(file, revision)}
        />
      </div>
      <div className="pw-diff-foot pw-flex">
        <span aria-live="polite">
          {locale === "en" ? `Keyboard · Row ${cursor + 1}` : `键盘 · 第 ${cursor + 1} 行`}
        </span>
        <span className="pw-keys">{m.keyboardInstructions}</span>
        <Button size="sm" variant="ghost" className="pw-end" onClick={open}>
          <MessageSquarePlus size={14} />
          {m.comment}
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
        title={m.lineComment}
        closeLabel={m.close}
      >
        {line && <Quote line={line} />}
        {rows
          .filter((n) => n.row === cursor)
          .map((n, i) => (
            <p key={i}>{n.body}</p>
          ))}
        <Textarea
          ref={field}
          aria-label={m.comment}
          placeholder={m.commentPlaceholder}
          maxLength={1200}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="pw-flex pw-end">
          <Button variant="secondary" onClick={close}>
            {m.cancel}
          </Button>
          <Button
            disabled={!draft.trim()}
            onClick={() => {
              if (line) update([...notes, { ...line, body: draft.trim(), resolved: false }])
              close()
            }}
          >
            {m.addComment}
          </Button>
        </div>
      </Dialog>
    </>
  )
}

type ReviewProps = Session &
  Notes & { tree: boolean; setTree: (tree: boolean) => void; select: (path: string) => void }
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
  const { locale, m } = useCaseCopy()
  const { issue, job, tree, setTree } = props
  return (
    <section className="pw-review" aria-label={m.fileReview}>
      <div className="pw-review-head pw-flex">
        <Segmented
          aria-label={m.fileView}
          value={tree ? "tree" : "diff"}
          onValueChange={(value) => setTree(value === "tree")}
          options={[
            { label: m.changes, value: "diff" },
            { label: m.workingTree, value: "tree" },
          ]}
        />
        {tree ? (
          <small className="pw-end">
            {job.step === 3 && job.phase !== "review" && job.phase !== "rejected"
              ? m.treeApplied
              : m.original}
          </small>
        ) : (
          job.step === 3 && (
            <div className="pw-summary">
              <small>
                {locale === "en"
                  ? `${issue.files.length} files changed`
                  : `${issue.files.length} 个文件有变更`}
              </small>
              <Counts files={issue.files} revision={job.revision} />
            </div>
          )
        )}
      </div>
      <div className="pw-scroll" key={String(tree) + job.revision}>
        {!tree && job.step !== 3 ? (
          <div className="pw-empty">
            <FileCode2 size={32} />
            <h2>{m.noPatch}</h2>
            <p>{job.phase === "idle" ? m.startOrInspect : m.patchWhenReady}</p>
            <Button variant="secondary" onClick={() => setTree(true)}>
              {m.viewTree}
            </Button>
          </div>
        ) : (
          issue.files.map((file) => <FilePanel key={file.path} {...props} file={file} />)
        )}
      </div>
    </section>
  )
}
