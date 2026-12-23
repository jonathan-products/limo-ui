import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import {
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Eye,
  Layers,
  NotebookPen,
  Pencil,
  Plus,
  Redo2,
  Trash2,
  Triangle,
  Undo2,
} from "lucide-react"
import { Button, SortableList } from "@limo-ui/react"
import { useLocale, type Locale } from "../../i18n"
import {
  apply,
  initial,
  insert,
  pick,
  redo,
  remove,
  reorder,
  undo,
  value,
  type Change,
  type Deck,
} from "./deck"
import { words } from "./words"
import { Canvas } from "./Canvas"
import { Generate } from "./Generate"
import { Show } from "./Show"
import { Versions } from "./Versions"
import { Design, Edit, Rewrite } from "./Tools"
import "./prism.css"
import "./compact.css"

function useStudio(locale: Locale) {
  const [state, set] = useState(initial)
  const [preview, toggle] = useState(false)
  const { deck, serial } = state
  const card = pick(deck)
  const index = deck.cards.indexOf(card)
  const t = words[locale]
  const commit = (next: Deck, action: Change) => set((s) => apply(s, next, action))
  const select = (n: number) =>
    set((s) => {
      const c = s.deck.cards[n]
      return c ? { ...s, deck: { ...s.deck, active: c.id } } : s
    })
  const render = (i: number) => (
    <Canvas card={deck.cards[i]} palette={deck.palette} index={i} locale={locale} />
  )
  return {
    state,
    t,
    locale,
    deck,
    serial,
    card,
    index,
    preview,
    toggle,
    commit,
    select,
    render,
    undo: () => set(undo),
    redo: () => set(redo),
  }
}
export type Studio = ReturnType<typeof useStudio>

function Icon({
  name,
  children,
  onClick,
  disabled,
}: {
  name: string
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className="pr-icon"
      aria-label={name}
      title={name}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}
function Bar({ d }: { d: Studio }) {
  const { t, preview, deck, state } = d
  const View = preview ? Pencil : Eye
  const label = preview ? t.editor : t.preview
  return (
    <header className="pr-bar">
      <div className="pr-brand">
        <span>
          <Triangle size={19} strokeWidth={2.5} />
        </span>
        Prism
      </div>
      <div className="pr-name">
        {value(deck.cards[0].title, d.locale)}
        <small>{t.brand}</small>
      </div>
      <div className="pr-changes">
        <Icon name={t.undo} disabled={!state.past.length} onClick={d.undo}>
          <Undo2 size={17} />
        </Icon>
        <Icon name={t.redo} disabled={!state.next.length} onClick={d.redo}>
          <Redo2 size={17} />
        </Icon>
        <Versions d={d} />
      </div>
      <Generate d={d} />
      <Button
        size="sm"
        variant="secondary"
        aria-label={label}
        title={label}
        onClick={() => d.toggle(!preview)}
        className="pr-view"
      >
        <View size={16} />
        <span>{label}</span>
      </Button>
      <Show
        count={deck.cards.length}
        index={d.index}
        onIndex={d.select}
        locale={d.locale}
        render={d.render}
      />
    </header>
  )
}
function Rail({ d }: { d: Studio }) {
  const { deck, t, locale, commit, serial } = d
  const rail = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const active = rail.current?.querySelector<HTMLButtonElement>('[aria-current="true"]')
    if (!rail.current?.contains(document.activeElement))
      active?.scrollIntoView?.({ block: "nearest", inline: "nearest" })
  }, [deck.active, deck.cards])
  return (
    <aside className="pr-rail" ref={rail}>
      <div className="pr-rail-head">
        <Layers size={16} />
        <b>{t.cards}</b>
        <span>{deck.cards.length}</span>
        <Icon
          name={t.add}
          disabled={deck.cards.length >= 12}
          onClick={() => commit(insert(deck, serial, true), "add")}
        >
          <Plus size={17} />
        </Icon>
      </div>
      <SortableList
        label={t.cards}
        className="pr-list"
        items={deck.cards.map((card, i) => ({
          id: card.id,
          label: String(i + 1).padStart(2, "0"),
          description: (
            <span className="pr-mini">
              <span aria-hidden="true">{d.render(i)}</span>
              <button
                className="pr-thumb"
                aria-current={card.id === deck.active}
                aria-label={t.card + " " + (i + 1) + " · " + value(card.title, locale)}
                onClick={() => d.select(i)}
              />
            </span>
          ),
        }))}
        moveLabel={(item, dir) =>
          locale === "en"
            ? t.moveCard + " " + Number(item.label) + " " + t[dir]
            : t[dir] + "卡片 " + Number(item.label)
        }
        onReorder={(items) =>
          commit(
            reorder(
              deck,
              items.map((item) => item.id),
            ),
            "move",
          )
        }
      />
      <small>{t.reorderHint}</small>
    </aside>
  )
}
function Stage({ d }: { d: Studio }) {
  const { t, card, index, deck, select, commit, serial, locale, preview } = d
  return (
    <section className="pr-stage" aria-label={t.card}>
      <div className="pr-page">
        <div className="pr-line">
          <Icon name={t.prev} disabled={index === 0} onClick={() => select(index - 1)}>
            <ChevronLeft size={18} />
          </Icon>
          <span role="status">
            {t.card} {index + 1} / {deck.cards.length}
          </span>
          <Icon name={t.next} disabled={index === deck.cards.length - 1} onClick={() => select(index + 1)}>
            <ChevronRight size={18} />
          </Icon>
          {!preview && (
            <div className="pr-actions">
              <Edit d={d} />
              <Rewrite d={d} />
              <Icon
                name={t.duplicate}
                disabled={deck.cards.length >= 12}
                onClick={() => commit(insert(deck, serial, false), "duplicate")}
              >
                <CopyPlus size={16} />
              </Icon>
              <Icon
                name={t.delete}
                disabled={deck.cards.length <= 1}
                onClick={() => commit(remove(deck), "delete")}
              >
                <Trash2 size={16} />
              </Icon>
            </div>
          )}
        </div>
        <Canvas card={card} palette={deck.palette} index={index} locale={locale} current />
        {!preview && (
          <div className="pr-notes">
            <NotebookPen size={16} />
            <div>
              <b>{t.notes}</b>
              <p>{value(card.notes, locale) || t.none}</p>
            </div>
            <Edit d={d} notes />
          </div>
        )}
      </div>
    </section>
  )
}
export function GammaCase({ locale }: { locale?: Locale } = {}) {
  const site = useLocale()
  const d = useStudio(locale ?? site.locale)
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        document.querySelector('[role="dialog"]:not([data-ending-style]):not([data-closed])')
      )
        return
      if ((e.target as Element)?.closest?.("input,textarea,[contenteditable=true]")) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault()
        if (e.shiftKey) d.redo()
        else d.undo()
      }
      if (!d.preview || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === "Escape") d.toggle(false)
      if (e.key === "ArrowRight") d.select(d.index + 1)
      if (e.key === "ArrowLeft") d.select(d.index - 1)
    }
    window.addEventListener("keydown", keys)
    return () => window.removeEventListener("keydown", keys)
  }, [d])
  return (
    <div className="pr-app" data-preview={d.preview} lang={d.locale}>
      <Bar d={d} />
      <div className="pr-work">
        {!d.preview && <Rail d={d} />}
        <Stage d={d} />
        {!d.preview && <Design d={d} />}
      </div>
    </div>
  )
}
