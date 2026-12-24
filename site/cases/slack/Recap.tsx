import { useState } from "react"
import { Checkbox, CopyButton, Textarea } from "@limo-ui/react"
import { ArrowUpRight, RefreshCw, RotateCcw, Sparkles } from "lucide-react"
import { scope, translate, type Row } from "./model"
import { team } from "./messages"
import type { Desk } from "./SlackCase"
function Line({ d, row, index, id }: { d: Desk; row: Row; index: number; id: string }) {
  const { t, locale, s, update } = d
  const m = s.messages.find((m) => m.id === row.id)!
  const text = row.text ?? translate(row.body, locale)
  const patch = (next: Partial<Row>) =>
    update((all) => ({
      ...all,
      [id]: all[id].map((item) => (item.id === row.id ? { ...item, ...next } : item)),
    }))
  const label = (row.task ? t.item : t.edit) + " " + (index + 1)
  return (
    <div className="cp-line" data-done={row.done}>
      {row.task && (
        <Checkbox
          checked={row.done}
          aria-label={(row.done ? t.doneTask : t.done) + " " + (index + 1)}
          onCheckedChange={(done) => patch({ done })}
        />
      )}
      <div>
        <Textarea
          aria-label={label}
          rows={2}
          value={text}
          onValueChange={(value) => patch({ text: value })}
          aria-invalid={!text.trim()}
        />
        {!text.trim() && <div role="alert">{t.discardEmpty}</div>}
        <div>
          <button
            className="cp-source"
            onClick={() => d.jump(m)}
            aria-label={t.source + " · " + team[m.author] + " " + m.time}
          >
            {team[m.author]} <i aria-hidden /> {m.time}
            <ArrowUpRight size={14} />
          </button>
          {row.text !== undefined && (
            <button
              className="cp-icon"
              aria-label={t.restore + " " + label}
              title={t.restore}
              onClick={(e) => {
                e.currentTarget.closest(".cp-line")?.querySelector("textarea")?.focus()
                patch({ text: undefined })
              }}
            >
              <RotateCcw size={13} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
export function Recap({ d, id }: { d: Desk; id: string }) {
  const { t, s, locale } = d
  const [checked, confirm] = useState(false)
  const rows = d.recaps[id]
  const sections = [false, true].map((task) => ({
    task,
    lines: rows.filter((row) => row.task === task),
  }))
  const changed = rows.length < scope(s.messages, id).length
  const text = sections
    .flatMap(({ lines }) => lines)
    .map(
      (row) => (row.task ? (row.done ? "[x] " : "[ ] ") : "") + (row.text ?? translate(row.body, locale)),
    )
    .join("\n")
  return (
    <div className="cp-feed cp-recap">
      <div className="cp-note">
        <Sparkles size={17} />
        {t.private}
      </div>
      {changed && <p role="status">{t.stale}</p>}
      {sections.map(({ task, lines }) => (
        <section key={String(task)}>
          <h3>
            {task ? t.tasks : t.notes}
            <small>
              {task ? lines.filter((r) => r.done).length + " / " + lines.length + " " + t.progress : ""}
            </small>
          </h3>
          {lines.map((row, index) => (
            <Line key={row.id} d={d} row={row} index={index} id={id} />
          ))}
          {task && !lines.length && <p>{t.emptyTasks}</p>}
        </section>
      ))}
      <div className="cp-recap-tools">
        {checked && !changed && (
          <small role="status">
            {t.ready} · {rows.length} {t.count}
          </small>
        )}
        <button
          className="cp-generate"
          aria-label={t.refresh}
          onClick={() => {
            d.recap(id)
            confirm(true)
          }}
        >
          <RefreshCw size={14} />
          {t.refresh}
        </button>
        <CopyButton
          text={text}
          size="sm"
          disabled={rows.some((r) => r.text !== undefined && !r.text.trim())}
        >
          {t.copy}
        </CopyButton>
      </div>
    </div>
  )
}
