import { useLayoutEffect, useRef } from "react"
import { Button, CodeEditor } from "@limo-ui/react"
import { AlertCircle, CheckCircle, Play, Terminal, Undo2 } from "lucide-react"
import type { Copy } from "./copy"
import { fields } from "./store"
import { samples, type Result, type Sample } from "./query"
import { Rows } from "./Rows"

type Props = {
  t: Copy
  sql: string
  result?: Result
  change: (sql: string) => void
  run: (sql: string) => void
}
function Results({ t, result, sql, run }: Props) {
  const feedback = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (result) feedback.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
  }, [result])
  if (!result)
    return (
      <div className="gv-empty">
        <Terminal size={25} />
        {t.ready}
      </div>
    )
  if (result.error) {
    const fix = sql === samples.broken
    const message = result.error === "table" ? t.tableError : t[result.error]
    return (
      <div ref={feedback} role="alert" className="gv-alert">
        <AlertCircle size={17} />
        <div>
          <strong>
            {t.queryFailed}
            {result.error === "column" ? " · 42703" : ""}
          </strong>
          <p>
            {message} <code>{result.detail}</code>
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => run(fix ? sql.replace("assignee", "owner") : samples.all)}
        >
          <Undo2 size={14} />
          {fix ? t.fix : t.restore}
        </Button>
      </div>
    )
  }
  if (result.count !== undefined)
    return (
      <div ref={feedback} className="gv-total">
        <code>count</code>
        <strong>{result.count}</strong>
      </div>
    )
  if (!result.rows.length)
    return (
      <div ref={feedback} className="gv-empty">
        {t.noRows}
        <Button variant="secondary" size="sm" onClick={() => run(samples.all)}>
          {t.restore}
        </Button>
      </div>
    )
  return <Rows t={t} rows={result.rows} fields={result.fields} />
}
export function SqlPane(props: Props) {
  const { t, sql, result, change, run } = props
  const resultTitle = useRef<HTMLDivElement>(null)
  const examples = Object.keys(samples) as Sample[]
  return (
    <section className="gv-query">
      <div className="gv-samples gv-row">
        <label>{t.samples}</label>
        {examples.map((key) => (
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={sql === samples[key]}
            key={key}
            onClick={() => change(samples[key])}
          >
            {t[key]}
          </Button>
        ))}
      </div>
      <div
        className="gv-code"
        onKeyDown={(event) => {
          if (
            event.target instanceof HTMLTextAreaElement &&
            !event.nativeEvent.isComposing &&
            (event.metaKey || event.ctrlKey) &&
            event.key === "Enter"
          ) {
            event.preventDefault()
            run(sql)
          }
        }}
      >
        <CodeEditor label={t.editor} value={sql} onValueChange={change} />
      </div>
      <div className="gv-row gv-query-tools">
        <details>
          <summary>{t.help}</summary>
          <p>{t.grammar}</p>
          <code>{fields.join(", ")}</code>
        </details>
        <Button
          className="gv-primary"
          size="sm"
          aria-keyshortcuts="Meta+Enter Control+Enter"
          onClick={() => run(sql)}
        >
          <Play size={13} />
          {t.run}
          <kbd aria-hidden="true">⌘ / Ctrl ↵</kbd>
        </Button>
      </div>
      <div className="gv-row gv-result-head" ref={resultTitle} tabIndex={-1} role="status">
        <strong>{t.results}</strong>
        {result && !result.error && (
          <span className="gv-row">
            <CheckCircle size={14} />
            {t.rows(result.count !== undefined ? 1 : result.rows.length)}
          </span>
        )}
        <small>{t.hint}</small>
      </div>
      <Results
        {...props}
        run={(query) => {
          run(query)
          resultTitle.current?.focus()
        }}
      />
    </section>
  )
}
