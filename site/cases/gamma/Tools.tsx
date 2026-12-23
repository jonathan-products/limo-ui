import { useRef, useState } from "react"
import {
  Button,
  Dialog,
  Input,
  RichTextEditor,
  Segmented,
  Textarea,
  type RichTextRun,
} from "@limo-ui/react"
import { Check, Pencil, SlidersHorizontal, Sparkles } from "lucide-react"
import { plain, replace, rewrite, runs, styles, valid, value, type Style } from "./deck"
import { Observatory } from "./Observatory"
import type { Studio } from "./GammaCase"

export function Design({ d }: { d: Studio }) {
  const { deck, card, t, commit } = d
  return (
    <section className="pr-design" aria-label={t.design}>
      <h2>
        <SlidersHorizontal size={16} />
        {t.design}
      </h2>
      <div className="pr-option">
        <h3>{t.layout}</h3>
        <div className="pr-layouts">
          {(["split", "full", "inset"] as const).map((layout) => (
            <button
              key={layout}
              title={t[layout]}
              aria-label={t[layout]}
              aria-pressed={card.layout === layout}
              onClick={() => {
                if (card.layout !== layout) commit(replace(deck, { layout }), "layout")
              }}
            >
              <span data-layout={layout}>
                <i />
                <i />
                <i />
              </span>
              <small>{t[layout]}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="pr-option">
        <h3>{t.palette}</h3>
        <div className="pr-themes">
          {(["dusk", "tide", "ember"] as const).map((palette) => (
            <button
              key={palette}
              title={t[palette]}
              aria-pressed={deck.palette === palette}
              aria-label={t[palette]}
              data-look={palette}
              onClick={() => {
                if (deck.palette !== palette) commit({ ...deck, palette }, "theme")
              }}
            >
              <span aria-hidden />
              <b>{t[palette]}</b>
              <i aria-hidden />
              <i aria-hidden />
              <i aria-hidden />
              {deck.palette === palette && <Check size={15} />}
            </button>
          ))}
        </div>
        <small>{t.all}</small>
      </div>
      <div className="pr-option pr-gallery">
        <h3>{t.illustration}</h3>
        <div>
          {t.scenes.map((name, scene) => (
            <button
              key={scene}
              type="button"
              aria-label={name}
              title={name}
              aria-pressed={card.scene === scene}
              onClick={() => {
                if (card.scene !== scene) commit(replace(deck, { scene }), "edit")
              }}
            >
              <Observatory palette={deck.palette} scene={scene} />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
export function Edit({ d, notes = false }: { d: Studio; notes?: boolean }) {
  const { card, deck, commit, locale, t } = d
  const [open, set] = useState(false)
  const [title, name] = useState("")
  const [body, write] = useState<readonly RichTextRun[]>([])
  const [note, change] = useState("")
  const [error, warn] = useState(false)
  const field = useRef<HTMLInputElement>(null)
  const editor = useRef<HTMLDivElement>(null)
  const memo = useRef<HTMLTextAreaElement>(null)
  const invalid = !valid(title, plain(body))
  function reset(next: boolean) {
    if (next) {
      name(value(card.title, locale))
      write(runs(card, locale))
      change(value(card.notes, locale))
      warn(false)
    }
    set(next)
  }
  function save() {
    if (notes) {
      if (note !== value(card.notes, locale)) commit(replace(deck, { notes: note }), "edit")
    } else {
      if (invalid) {
        warn(true)
        if (!title.trim() || title.length > 64) field.current?.focus()
        else editor.current?.querySelector<HTMLElement>('[role="textbox"]')?.focus()
        return
      }
      const dirtyTitle = title.trim() !== value(card.title, locale)
      const dirtyBody = JSON.stringify(body) !== JSON.stringify(runs(card, locale))
      if (dirtyTitle || dirtyBody)
        commit(
          replace(deck, { ...(dirtyTitle ? { title: title.trim() } : {}), ...(dirtyBody ? { body } : {}) }),
          "edit",
        )
    }
    set(false)
  }
  const label = notes ? t.editNotes : t.edit
  return (
    <Dialog
      className="pr-dialog"
      open={open}
      onOpenChange={reset}
      title={label}
      initialFocus={notes ? memo : field}
      trigger={
        <button className={notes ? "pr-icon" : "pr-text"} aria-label={label} title={label}>
          <Pencil size={15} />
          {!notes && <span>{t.editor}</span>}
        </button>
      }
    >
      {notes ? (
        <>
          <Textarea ref={memo} aria-label={t.notes} rows={5} value={note} onValueChange={change} />
          <small>{t.notesHint}</small>
        </>
      ) : (
        <>
          <label>
            {t.title}
            <Input ref={field} value={title} onValueChange={name} />
          </label>
          <div ref={editor}>
            {t.body}
            <RichTextEditor label={t.body} value={body} onValueChange={write} />
          </div>
          <small role={error && invalid ? "alert" : undefined}>{t.hint}</small>
        </>
      )}
      <div className="pr-foot">
        <Button variant="secondary" onClick={() => set(false)}>
          {t.cancel}
        </Button>
        <Button onClick={save}>{t.save}</Button>
      </div>
    </Dialog>
  )
}
export function Rewrite({ d }: { d: Studio }) {
  const { deck, t, card, locale, commit } = d
  const [open, set] = useState(false)
  const [mode, pick] = useState<Style>("concise")
  const original = plain(runs(card, locale))
  const suggestion = rewrite(original, mode, locale)
  const same = suggestion === original
  return (
    <Dialog
      className="pr-dialog"
      title={t.rewrite}
      description={t.rewriteHint}
      open={open}
      onOpenChange={(next) => {
        if (next) pick("concise")
        set(next)
      }}
      trigger={
        <button className="pr-text pr-accent" title={t.rewrite} aria-label={t.rewrite}>
          <Sparkles size={16} />
          <span>{t.rewrite}</span>
        </button>
      }
    >
      <Segmented
        aria-label={t.rewrite}
        value={mode}
        onValueChange={(v) => pick(v as Style)}
        options={styles.map((value) => ({ label: t[value], value }))}
      />
      <div className="pr-diff">
        <b>{t.before}</b>
        <p>{original}</p>
      </div>
      <div className="pr-diff pr-suggestion" aria-live="polite">
        <b>{t.after}</b>
        <p>{same ? t.noChange : suggestion}</p>
      </div>
      <div className="pr-foot">
        <Button variant="secondary" onClick={() => set(false)}>
          {t.cancel}
        </Button>
        <Button
          disabled={same}
          onClick={() => {
            commit(replace(deck, { body: suggestion }), "rewrite")
            set(false)
          }}
        >
          {t.apply}
        </Button>
      </div>
    </Dialog>
  )
}
