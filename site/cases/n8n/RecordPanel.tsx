import { useLayoutEffect, useRef, useState } from "react"
import { Button, CodeBlock, DataGrid, Segmented, type TableColumn } from "@limo-ui/react"
import {
  ArrowUpLeft,
  ChevronLeft,
  ChevronRight,
  LocateFixed,
  CircleAlert,
  Inbox,
  Braces,
} from "lucide-react"
import { read, result, payload, validZip, type Order, type Run, type Step } from "./engine"
import { type Copy } from "./copy"
import { StatusIcon } from "./History"

type Props = { t: Copy; run: Run; step: Step; itemId?: string; pick: (step: Step, id?: string) => void }
type Data = Props & {
  rows: readonly Order[]
  item: Order
  side: "input" | "output"
  select: (item: Order) => void
}
function ItemGrid({ run, t, rows, item, side, select, step }: Data) {
  const root = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const scroll = root.current!
    const row = scroll.querySelector('[aria-current="true"]')?.closest("tr")
    if (!row) return
    const rect = row.getBoundingClientRect()
    const bounds = scroll.getBoundingClientRect()
    if (rect.bottom > bounds.bottom || rect.top < bounds.top + 36)
      scroll.scrollTop += rect.top - bounds.top - scroll.clientHeight / 2
  }, [item, step])
  const raw = step === "trigger" || (step === "normalize" && side === "input")
  const columns: TableColumn<Order>[] = [
    {
      id: "id",
      label: t.order,
      value: (r) => r.id,
      render: (r) => (
        <button
          type="button"
          className="sw-id"
          aria-current={item === r || undefined}
          data-id={r.id}
          onClick={() => select(r)}
        >
          <span>{rows.indexOf(r) + 1}</span>
          {r.id}
        </button>
      ),
    },
    { id: "city", label: t.city, value: (r) => r.shipping.city, render: (r) => r.shipping.city },
    {
      id: "tier",
      label: t.tier,
      value: (r) => r.tier,
      render: (r) => <span className={"sw-tier sw-" + r.tier}>{t[r.tier]}</span>,
    },
    {
      id: "zip",
      label: raw ? "shipping.zip" : "postalCode",
      value: (r) => read(r, raw ? "shipping.zip" : run.path) ?? "",
      render: (r) => {
        const value = read(r, raw ? "shipping.zip" : run.path)
        return validZip(value) ? (
          value
        ) : (
          <span data-state="failed" className="sw-row">
            <CircleAlert size={14} />
            {value ?? "null"}
          </span>
        )
      },
    },
  ]
  function activate(target: Element) {
    const id = target.closest("tr")?.querySelector<HTMLButtonElement>(".sw-id")?.dataset.id
    const row = rows.find((r) => r.id === id)
    if (row) select(row)
  }
  return (
    <div
      ref={root}
      className="sw-grid"
      onKeyDown={(event) => {
        const target = event.target as HTMLElement
        if (target.matches("td") && ["Enter", " "].includes(event.key)) {
          event.preventDefault()
          activate(target)
        }
      }}
      onClick={(e) => {
        const target = e.target as Element
        if (!target.closest("button")) activate(target)
      }}
    >
      <DataGrid
        className="sw-grid-frame"
        label={t.grid}
        rows={[...rows]}
        columns={columns}
        selectable={false}
        resizable={false}
      />
    </div>
  )
}

function ItemDetails({ run, step, rows, item, t, side, select }: Data) {
  const index = rows.indexOf(item)
  const value = payload(run, step, item, side)
  const error = step === "validate" && !validZip(read(item, run.path))
  const outputPending = side === "output" && result(run, step).status === "running"
  return (
    <section className="sw-data" aria-label={t.itemData}>
      <div className="sw-row sw-pager">
        <Braces size={16} />
        <strong>{item.id}</strong>
        <Button
          className="sw-push"
          size="sm"
          variant="ghost"
          aria-label={t.previous}
          disabled={!index}
          onClick={() => select(rows[index - 1])}
        >
          <ChevronLeft size={15} />
        </Button>
        <span>{t.item(index + 1, rows.length)}</span>
        <Button
          size="sm"
          variant="ghost"
          aria-label={t.next}
          disabled={index === rows.length - 1}
          onClick={() => select(rows[index + 1])}
        >
          <ChevronRight size={15} />
        </Button>
      </div>
      <div className="sw-value" key={item.id + step}>
        {error && (
          <div className="sw-warning">
            <CircleAlert size={16} />
            <div>
              <strong>{read(item, run.path) ? t.invalid : t.missing}</strong>
              <code>{run.path} → postalCode</code>
            </div>
          </div>
        )}
        {outputPending || value === null ? (
          <p>{outputPending ? t.pending : t.noOutput}</p>
        ) : (
          <CodeBlock
            filename={t[side] + " · JSON"}
            code={JSON.stringify(value, null, 2)}
            labels={{ code: t.itemData, copied: t.copied, error: t.error }}
            copyLabel={t.copy}
          />
        )}
      </div>
    </section>
  )
}

export function RecordPanel(props: Props) {
  const { run, t, step, pick, itemId } = props
  const { rows, status, error } = result(run, step)
  const [side, setSide] = useState<"input" | "output">(status === "success" ? "output" : "input")
  const [pane, view] = useState("details")
  const item = rows.find((r) => r.id === itemId) ?? rows[Math.max(error, 0)]
  const select = (next: Order) => {
    pick(step, next.id)
    view("details")
  }
  const showError = run.status === "failed" && (step !== "validate" || item !== rows[error])
  const data = { ...props, item, rows, side, select }
  return (
    <section className="sw-record" data-pane={pane}>
      <div className="sw-row sw-strip">
        <StatusIcon status={status} />
        <h3>{step === "trigger" ? t[run.trigger] : t[step]}</h3>
        <span>{t.count(rows.length)}</span>
        {item && (
          <Segmented
            aria-label={t.side}
            value={side}
            onValueChange={(s) => setSide(s as typeof side)}
            options={[
              { value: "input", label: t.input },
              { value: "output", label: t.output },
            ]}
          />
        )}
        <div className="sw-row sw-jump">
          {showError && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                pick("validate")
                view("details")
                setSide("input")
              }}
            >
              <LocateFixed size={15} />
              {t.locate}
            </Button>
          )}
          {item && step !== "trigger" && (
            <Button variant="ghost" size="sm" onClick={() => pick("trigger", item.id)}>
              <ArrowUpLeft size={15} />
              {t.source}
            </Button>
          )}
        </div>
      </div>
      {item ? (
        <>
          <div className="sw-row sw-tabs">
            <Segmented
              aria-label={t.inspect}
              value={pane}
              onValueChange={view}
              options={[
                { value: "details", label: t.details },
                { value: "items", label: t.items },
              ]}
            />
          </div>
          <div className="sw-inspector">
            <ItemGrid {...data} />
            <ItemDetails {...data} />
          </div>
        </>
      ) : (
        <div className="sw-empty">
          <Inbox size={24} />
          {run.status === "empty"
            ? t.noInput
            : status === "skipped"
              ? t.noRun
              : status === "waiting"
                ? t.pending
                : t.noRows}
        </div>
      )}
    </section>
  )
}
