import { useRef, useState, type RefObject } from "react"
import { Button, Drawer, Input, Field, AdaptiveHeight } from "@limo-ui/react"
import { ArrowRight, Check, LockKeyhole, ShieldAlert } from "lucide-react"
import { canEdit, fields, invalid, members, scopes, states, type Issue, type Role } from "./store"
import type { Copy } from "./copy"

type Props = {
  role: Role
  t: Copy
  row: Issue
  origin: RefObject<HTMLElement | null>
  save: (row: Issue) => void
  close: () => void
}
export function RowEditor({ role, t, row, origin, save, close }: Props) {
  const [draft, change] = useState(row)
  const [attempted, attempt] = useState(false)
  const title = useRef<HTMLInputElement>(null)
  const allowed = canEdit(role, row)
  const problem = invalid(draft)
  const changed = fields.filter((key) => draft[key] !== row[key])
  const rejected = !canEdit(role, draft)
  function submit() {
    attempt(true)
    if (problem || rejected || !allowed) return
    save(draft)
  }
  const menu = (key: "owner" | "scope" | "status", options: readonly string[]) => (
    <label>
      {t[key]}
      <select
        disabled={!allowed}
        value={draft[key]}
        onChange={(e) => change({ ...draft, [key]: e.target.value })}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {key === "owner" ? option : t[option as Issue["status"] | Issue["scope"]]}
          </option>
        ))}
      </select>
    </label>
  )
  const heading = row.id ? (allowed ? t.edit : t.preview) + " · " + row.id : t.insert
  return (
    <Drawer
      title={heading}
      className="gv-overlay gv-editor"
      description={"public.issues · " + t[role]}
      closeLabel={t.close}
      open
      onOpenChange={(open) => {
        if (!open) close()
      }}
      finalFocus={origin}
      initialFocus={allowed ? title : undefined}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={close}>
            {allowed ? t.cancel : t.close}
          </Button>
          {allowed && (
            <Button
              className="gv-primary"
              size="sm"
              onClick={submit}
              disabled={!changed.length || rejected}
            >
              <Check size={15} />
              {row.id ? t.save : t.add}
            </Button>
          )}
        </>
      }
    >
      <form
        className="gv-form"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {!allowed && (
          <div className="gv-hint gv-row">
            <LockKeyhole size={16} />
            {t.denied}
          </div>
        )}
        <Field label={t.title} error={attempted && problem === "badTitle" ? t.badTitle : undefined}>
          <Input
            ref={title}
            readOnly={!allowed}
            value={draft.title}
            maxLength={80}
            onChange={(e) => change({ ...draft, title: e.target.value })}
          />
        </Field>
        <div className="gv-pair">
          {menu("status", states)}
          {menu("scope", scopes)}
        </div>
        <div className="gv-pair">
          {menu("owner", members)}
          <Field label={t.points} error={attempted && problem === "badPoints" ? t.badPoints : undefined}>
            <Input
              type="number"
              readOnly={!allowed}
              value={Number.isNaN(draft.points) ? "" : draft.points}
              onChange={(e) => change({ ...draft, points: e.target.valueAsNumber })}
            />
          </Field>
        </div>
        {allowed && (
          <AdaptiveHeight>
            {rejected ? (
              <div className="gv-alert" role="alert">
                <ShieldAlert size={18} />
                <p>{t.check}</p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => change({ ...draft, owner: row.owner })}
                >
                  {t.resetOwner}
                </Button>
              </div>
            ) : (
              <div className="gv-diff">
                <strong>{t.diff}</strong>
                {changed.length ? (
                  changed.map((key) => (
                    <div key={key}>
                      <code>{key}</code>
                      <div className="gv-row">
                        <del>{row[key] || "—"}</del>
                        <ArrowRight size={14} />
                        <ins>{String(draft[key]) || "—"}</ins>
                      </div>
                    </div>
                  ))
                ) : (
                  <p>{t.unchanged}</p>
                )}
              </div>
            )}
          </AdaptiveHeight>
        )}
      </form>
    </Drawer>
  )
}
