import { useRef, useState, type RefObject } from "react"
import { Drawer, Dialog, SavedViews, Input, Field, Button } from "@limo-ui/react"
import { Check } from "lucide-react"
import type { Locale } from "../../i18n"
import { copy, type Copy } from "./copy"
import { headline, check, options, presets, type Story, type Stack, type Saved } from "./model"
import { Cover } from "./Stories"

type Surface = {
  t: Copy
  locale: Locale
  open: boolean
  close: () => void
  origin: RefObject<HTMLElement | null>
}
type SaveProps = Surface & {
  saved: Saved[]
  current: Saved
  pick: (id: string) => void
  save: (name: string) => void
  remove: (id: string) => void
}
export function ViewPanel({ t, open, close, origin, saved, current, pick, save, remove }: SaveProps) {
  const [error, report] = useState<"long" | "duplicate">()
  const input = useRef<HTMLInputElement>(null)
  const [name, write] = useState("")
  function submit(name: string) {
    const names = [
      ...saved.map((v) => v.name),
      ...Object.keys(presets).flatMap((key) => [
        copy.en[key as keyof typeof presets],
        copy["zh-CN"][key as keyof typeof presets],
      ]),
    ]
    if (name.length > 32 || names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      report(name.length > 32 ? "long" : "duplicate")
      input.current?.focus()
      return
    }
    save(name)
  }
  return (
    <Dialog
      className="at-popup"
      title={t.manage}
      initialFocus={input}
      description={t.viewHint}
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      finalFocus={origin}
    >
      <div>
        <SavedViews
          label={t.views}
          views={saved.map((item) => ({ id: item.id, label: item.name, protected: item.id in presets }))}
          value={current.id}
          onValueChange={pick}
          onRemove={remove}
        />
        <form
          className="at-new-view"
          onSubmit={(e) => {
            e.preventDefault()
            if (name.trim()) submit(name.trim())
          }}
        >
          <Input
            ref={input}
            value={name}
            aria-label={t.viewName}
            placeholder={t.viewName}
            aria-invalid={!!error}
            onValueChange={(v) => {
              report(undefined)
              write(v)
            }}
          />
          <Button size="sm" type="submit" className="at-main-action" disabled={!name.trim()}>
            {t.save}
          </Button>
        </form>
        {error && (
          <p className="at-error" role="alert">
            {t[error]}
          </p>
        )}
      </div>
    </Dialog>
  )
}
type EditProps = Surface & { records: Story[]; save: (patch: Partial<Story>) => void }
export function EditPanel({ t, locale, open, close, origin, records, save }: EditProps) {
  const row = records[0]
  const batch = records.length > 1
  const creating = !row.id
  const [patch, set] = useState<Partial<Story>>({})
  const [attempted, attempt] = useState(false)
  const title = useRef<HTMLInputElement>(null)
  const { title: edited, ...fields } = patch
  const normalized = edited?.trim() === headline(row, locale) ? fields : patch
  const draft = { ...row, ...normalized }
  const error = check(draft)
  const changes = records.filter((r) =>
    Object.entries(normalized).some(([key, value]) => r[key as keyof Story] !== String(value).trim()),
  )
  const disabled = !creating && !changes.length
  function commit() {
    attempt(true)
    if (disabled || error) return
    save(creating ? draft : normalized)
  }
  const pick = (key: Stack) => (
    <label>
      {t[key]}
      <select
        aria-label={t[key]}
        value={batch ? (patch[key] ?? "") : draft[key]}
        onChange={(e) => {
          const { [key]: previous, ...rest } = patch
          set(e.target.value ? { ...patch, [key]: e.target.value } : rest)
        }}
      >
        {batch && <option value="">{t.keep}</option>}
        {options[key].map((value) => (
          <option key={value} value={value}>
            {value in t ? t[value as Story["stage"] | Story["channel"]] : value}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <Drawer
      className="at-popup at-editor"
      open={open}
      title={batch ? t.batch(records.length) : creating ? t.add : t.edit}
      description={t.workspace + " · " + t.stories}
      finalFocus={origin}
      initialFocus={batch ? undefined : title}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={close}>
            {t.cancel}
          </Button>
          <Button size="sm" className="at-main-action" disabled={disabled} onClick={commit}>
            <Check size={15} />
            {batch ? t.apply : creating ? t.create : t.change}
          </Button>
        </>
      }
    >
      <form
        className="at-form"
        onSubmit={(e) => {
          e.preventDefault()
          commit()
        }}
      >
        {batch ? (
          <div className="at-batch-list">
            {records.map((r) => (
              <div key={r.id}>
                <Cover id={r.id} />
                <span>{headline(r, locale)}</span>
                <small>{r.owner}</small>
              </div>
            ))}
          </div>
        ) : (
          <>
            <Cover id={row.id} />
            <Field label={t.title} error={attempted && error === "badTitle" ? t.badTitle : undefined}>
              <Input
                ref={title}
                value={patch.title ?? headline(row, locale)}
                maxLength={80}
                onValueChange={(title) => set({ ...patch, title })}
              />
            </Field>
          </>
        )}
        {pick("stage")}
        {pick("owner")}
        {pick("channel")}
        <Field label={t.date} error={attempted && error === "badDate" ? t.badDate : undefined}>
          <Input
            type="date"
            value={batch ? (patch.date ?? "") : draft.date}
            onChange={(e) => {
              const { date, ...rest } = patch
              set(batch && !e.target.value ? rest : { ...patch, date: e.target.value })
            }}
          />
        </Field>
        {batch && <small>{t.skip}</small>}
        <button type="submit" hidden disabled={disabled} />
      </form>
    </Drawer>
  )
}
