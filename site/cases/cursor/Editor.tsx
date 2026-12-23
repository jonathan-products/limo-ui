import { useLayoutEffect, useRef, useState, type FormEvent } from "react"
import { Button, CodeEditor, Input } from "@limo-ui/react"
import {
  ChevronRight,
  CodeXml,
  CornerDownLeft,
  FileCode2,
  MousePointer2,
  Plus,
  SquarePen,
  X,
} from "lucide-react"
import { checks, files, initial, location, reference, target } from "./model"
import { ids, interpret } from "./session"
import type { Parcel } from "./CursorCase"
import { Review } from "./Review"

const tokens =
  /(\/\/.*|"(?:[^"\\]|\\.)*"|\b(?:const|let|while|for|if|import|export|from|function|type|new|return)\b|\b[A-Za-z_$][\w$]*(?=\()|\b(?:[A-Z]\w*|number|string|\d+)\b)/g
function Paint({ code }: { code: string }) {
  if (code.length > 12000) return code
  return code.split(tokens).map((v, i) => {
    if (i % 2 === 0) return v
    const color = v.startsWith("//")
      ? "comment"
      : v.startsWith('"')
        ? "string"
        : /^(?:[A-Z]|number|string|\d)/.test(v)
          ? "type"
          : /^(?:const|let|while|for|if|import|export|from|function|type|new|return)$/.test(v)
            ? "kw"
            : "fn"
    return (
      <span data-token={color} key={i}>
        {v}
      </span>
    )
  })
}
function Inline({ p, close }: { p: Parcel; close: () => void }) {
  const { c, inline } = p
  if (!inline) return null
  return (
    <form
      className="pc-inline"
      onSubmit={(e) => {
        e.preventDefault()
        const intent = interpret(p.instruction)
        if (!intent || intent === "ask") {
          p.notify("unsupported")
          return
        }
        p.request(intent, inline, p.instruction, "inline")
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault()
          close()
        }
      }}
    >
      <div className="pc-row">
        <SquarePen size={14} />
        {c.inline} · <code>{location(inline)}</code>
        <div className="pc-spacer" />
        <Button iconOnly aria-label={c.cancel} variant="ghost" size="sm" onClick={close}>
          <X size={15} />
        </Button>
      </div>
      <div className="pc-row">
        <Input
          size="sm"
          autoFocus
          aria-label={c.instructions}
          value={p.instruction}
          maxLength={500}
          onChange={(e) => p.instruct(e.target.value)}
          placeholder={c.editHelp}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.nativeEvent.isComposing || e.keyCode === 229)) e.preventDefault()
          }}
        />
        <Button size="sm" type="submit" disabled={!p.instruction.trim() || !!p.job} aria-label={c.propose}>
          <span>{c.propose}</span>
          <CornerDownLeft size={14} />
        </Button>
      </div>
    </form>
  )
}

function useBuffer(p: Parcel) {
  const { file, jumpTo, positions, s } = p
  const form = useRef<HTMLFormElement>(null)
  const mirror = useRef<HTMLPreElement>(null)
  const input = () => form.current?.elements.namedItem("source") as HTMLTextAreaElement | null
  function record(el: HTMLTextAreaElement) {
    const { selectionStart: start, selectionEnd: end, scrollTop: top, scrollLeft: left } = el
    positions.current[file] = { start, end, top, left }
    if (mirror.current) mirror.current.style.transform = "translate(" + -left + "px," + -top + "px)"
  }
  function select(e: FormEvent<HTMLFormElement>) {
    const el = e.target
    if (!(el instanceof HTMLTextAreaElement)) return
    record(el)
    p.move(reference({ ...s.docs, [file]: el.value }, file, el.selectionStart, el.selectionEnd))
  }
  useLayoutEffect(() => {
    const el = input()
    if (!el) return
    const pos = positions.current[file]
    const dest = jumpTo?.file === file ? jumpTo : null
    if (dest) el.focus({ preventScroll: true })
    el.setSelectionRange(dest?.start ?? pos?.start ?? 0, dest?.end ?? pos?.end ?? 0)
    const line = el.value.slice(0, el.selectionStart).split("\n").length
    const row = parseFloat(getComputedStyle(el).lineHeight) || 22
    el.scrollTop = dest && !dest.restore ? Math.max(0, (line - 3) * row) : (pos?.top ?? 0)
    el.scrollLeft = dest && !dest.restore ? 0 : (pos?.left ?? 0)
    record(el)
    if (dest) p.seek(null)
  }, [file, jumpTo])
  return { form, mirror, input, select, record }
}

function Buffer({ p }: { p: Parcel }) {
  const { file, s, c } = p
  const { form, mirror, input, select, record } = useBuffer(p)
  const text = s.docs[file]
  const pos = p.cursor.file === file && p.cursor.source === text ? p.cursor : reference(s.docs, file, 0, 0)
  const [focused, focus] = useState(false)
  const line = text.slice(0, pos.start).split("\n").length
  const span = pos.text.replace(/\n$/, "").split("\n").length
  function range() {
    const el = input()
    return el ? reference(s.docs, file, el.selectionStart, el.selectionEnd) : pos
  }
  function inline() {
    const selected = range()
    if (!selected.text.trim()) {
      p.notify("pick")
      input()?.focus()
      return
    }
    p.edit(selected)
    p.notify(null)
    p.instruct(file === "estimate" ? c.editHelp : file === "calendar" ? c.month : c.tests)
  }
  function add() {
    const selected = range()
    if (!selected.text.trim()) {
      p.notify("pick")
      return
    }
    p.bind(selected)
    p.focusComposer.current = !p.input.current
    p.talk(true)
    p.input.current?.focus()
  }
  function close() {
    const sel = p.inline
    p.edit(null)
    if (p.job?.origin === "inline") p.cancel()
    if (sel && sel.source === text) p.jump(sel)
    else input()?.focus()
  }
  const picked = pos.end > pos.start
  const latest = p.runs.at(-1)!
  const error =
    ids.every((id) => s.docs[id] === latest[id]) &&
    checks(latest).find((row) => row.ref.file === file && row.actual !== "—" && row.actual !== row.expected)
  const issue = error && text.slice(0, error.ref.start).split("\n").length

  return (
    <>
      <form
        ref={form}
        className="pc-buffer"
        onSubmit={(e) => e.preventDefault()}
        onFocus={() => focus(true)}
        onBlur={() => focus(false)}
        onScrollCapture={(e) => {
          if (e.target instanceof HTMLTextAreaElement) record(e.target)
        }}
        onSelect={select}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || (!e.ctrlKey && !e.metaKey)) return
          if (e.key.toLowerCase() === "k") {
            e.preventDefault()
            inline()
          }
          if (e.key.toLowerCase() === "i") {
            e.preventDefault()
            add()
          }
        }}
      >
        <div className="pc-paint" aria-hidden>
          <pre ref={mirror}>
            <i
              className="pc-guide"
              data-selected={picked}
              hidden={focused && picked}
              style={{ top: line - 1 + "lh", height: span + "lh" }}
            />
            {issue && error && (
              <i
                className="pc-failing"
                style={{ top: issue - 1 + "lh", height: error.ref.text.split("\n").length + "lh" }}
              />
            )}
            <Paint code={text} />
          </pre>
        </div>
        <CodeEditor key={file} name="source" value={text} label={files[file]} onValueChange={p.setCode} />
      </form>
      {p.inline ? (
        <Inline p={p} close={close} />
      ) : (
        <div className="pc-row pc-tools">
          <button
            className="pc-plain"
            onClick={() => p.jump(file === "estimate" ? target(s.docs) : reference(s.docs, file))}
          >
            <MousePointer2 size={13} />
            {file === "estimate" ? c.focus : c.selectFile}
          </button>
          <button className="pc-plain" onClick={add} disabled={!picked}>
            <Plus size={14} />
            {c.pin}
          </button>
          <div className="pc-spacer" />
          <span className="pc-position">
            {picked
              ? pos.text.length + " " + c.selected
              : c.line +
                " " +
                line +
                ", " +
                c.column +
                " " +
                (pos.start - text.lastIndexOf("\n", pos.start - 1))}
          </span>
          <Button
            size="sm"
            variant="secondary"
            aria-label={c.inline}
            aria-keyshortcuts="Meta+K Control+K"
            onClick={inline}
            disabled={!!p.job}
          >
            <SquarePen size={13} />
            {c.inline}
            <kbd aria-hidden data-shortcut="⌘K" />
          </Button>
        </div>
      )}
    </>
  )
}
export function Editor({ p }: { p: Parcel }) {
  const { c, s, file } = p
  const tabs = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const tab = tabs.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" })
  }, [file])
  return (
    <section className="pc-editor" aria-label={c.editor}>
      <div className="pc-row pc-tabs" ref={tabs}>
        {ids.map((id) => (
          <button key={id} className="pc-plain" aria-pressed={file === id} onClick={() => p.open(id)}>
            <b aria-hidden>TS</b>
            {files[id].split("/")[1]}
            {s.docs[id] !== initial[id] && <i aria-label={c.edited} />}
          </button>
        ))}
      </div>
      <div className="pc-row pc-crumb">
        {files[file].split("/")[0]}
        <ChevronRight size={13} />
        <FileCode2 size={13} />
        {files[file].split("/")[1]}
        <ChevronRight size={13} />
        <CodeXml size={13} />
        {file === "estimate" ? "estimate" : file === "calendar" ? "dateKey" : "it"}
      </div>
      <Buffer p={p} />
      <Review
        s={s}
        c={c}
        runs={p.runs}
        panel={p.panel}
        show={p.show}
        onDecide={p.onDecide}
        jump={p.jump}
        quick={p.quick}
      />
    </section>
  )
}
