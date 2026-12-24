import { useRef, useState } from "react"
import { Button, Dialog, Input } from "@limo-ui/react"
import {
  Bookmark,
  Check,
  ChartNoAxesCombined,
  ChevronRight,
  Columns2,
  Filter,
  Grid2X2,
  Plus,
  Trash2,
} from "lucide-react"
import { createView, filters, nameOf, range, validate, type View } from "./insights"
import { copy } from "./copy"
import type { Lab } from "./PostHogCase"

export function SaveView({ lab }: { lab: Lab }) {
  const { t, s, views, store, locale } = lab
  const [draft, change] = useState("")
  const [open, toggle] = useState(false)
  const [submitted, submit] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const names = views.flatMap((v) => [nameOf(v, copy.en), nameOf(v, copy["zh-CN"])])
  const error = validate(draft, names)
  function save() {
    submit(true)
    if (error) {
      field.current?.focus()
      return
    }
    const view = createView(s, lab.nextId.current++, draft)
    store([view, ...views])
    lab.announce(view)
    toggle(false)
  }
  return (
    <Dialog
      title={t.newTitle}
      description={t.scope}
      className="it-overlay"
      initialFocus={field}
      open={open}
      onOpenChange={(value) => {
        if (value) {
          change("")
          submit(false)
        }
        toggle(value)
      }}
      trigger={
        <Button size="sm" className="it-save">
          <Plus size={15} />
          {t.save}
        </Button>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <label>
          {t.name}
          <Input
            ref={field}
            value={draft}
            onValueChange={change}
            placeholder={t.placeholder}
            aria-invalid={submitted && !!error}
          />
        </label>
        {submitted && error && <p role="alert">{t[error]}</p>}
        <p>
          {range(s.query, locale)} · {filters(s.query, t)}
        </p>
        <div className="it-actions">
          <Button variant="secondary" onClick={() => toggle(false)}>
            {t.cancel}
          </Button>
          <Button type="submit">{t.create}</Button>
        </div>
      </form>
    </Dialog>
  )
}
function Entry({ lab, v }: { lab: Lab; v: View }) {
  const { t, locale, navigate, views, store, pin, s } = lab
  const [open, setOpen] = useState(false)
  const name = nameOf(v, t)
  const title = range(v.query, locale) + " · " + filters(v.query, t)
  const current = s.reference?.id === v.id
  const row = useRef<HTMLDivElement>(null)
  return (
    <div className="it-entry" ref={row}>
      <button
        title={title}
        onClick={() =>
          navigate({
            query: { ...v.query },
            mode: v.mode,
            tab: v.tab,
            relative: v.relative,
            volume: v.volume,
            group: v.group,
            stage: v.stage,
            cohort: v.cohort,
            reference: v.reference,
          })
        }
      >
        <Bookmark size={14} />
        <span>{name}</span>
      </button>
      <button
        aria-label={t.compare + " " + name}
        title={t.compare + " " + name}
        aria-pressed={current}
        onClick={() => (current ? navigate({ reference: null }) : pin(v))}
      >
        {current ? <Check size={15} /> : <Columns2 size={14} />}
        <span>{t.compare}</span>
      </button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        className="it-overlay"
        title={t.deleteTitle}
        description={t.deleteHelp}
        trigger={
          <button aria-label={t.remove + " " + name} title={t.remove + " " + name}>
            <Trash2 size={14} />
          </button>
        }
      >
        <strong>{name}</strong>
        <p>{title}</p>
        <div className="it-actions">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            {t.cancel}
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              const target =
                row.current?.nextElementSibling?.querySelector("button") ??
                row.current?.previousElementSibling?.querySelector("button") ??
                row.current?.closest("nav")?.querySelector<HTMLButtonElement>(".it-link[aria-pressed=true]")
              store(views.filter((x) => x.id !== v.id))
              requestAnimationFrame(() => target?.focus())
              setOpen(false)
            }}
          >
            {t.remove}
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
export function Sidebar({ lab }: { lab: Lab }) {
  const { s, t, views, navigate } = lab
  return (
    <nav aria-label={t.navigation} className="it-nav">
      <h3>
        <ChartNoAxesCombined size={16} />
        {t.insights}
      </h3>
      {(["activation", "retention"] as const).map((tab) => {
        const Icon = tab === "activation" ? Filter : Grid2X2
        return (
          <button
            className="it-link"
            key={tab}
            aria-pressed={s.tab === tab}
            onClick={() => navigate({ tab })}
          >
            <Icon size={15} />
            {t[tab]}
            {tab === s.tab && <ChevronRight size={13} />}
          </button>
        )
      })}
      <h3>
        {t.saved}
        <span>{views.length}</span>
      </h3>
      {views.map((v) => (
        <Entry key={v.id} v={v} lab={lab} />
      ))}
      <p className="it-side-note">{views.length ? t.comparisonHelp : t.noViews}</p>
    </nav>
  )
}
