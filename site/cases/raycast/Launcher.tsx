import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { Button, CommandPalette, KeyboardShortcut, SearchField } from "@limo-ui/react"
import {
  ArrowUpRight,
  ClipboardList,
  CornerDownLeft,
  FilePenLine,
  History,
  Keyboard,
  ListChecks,
  LockKeyhole,
  NotebookPen,
  Pin,
  SearchX,
  Sparkles,
  Star,
  Undo2,
  WandSparkles,
  X,
} from "lucide-react"
import { assigned, meta, results, type Id } from "./model"
import type { Desk } from "./RaycastCase"

const icons = {
  extract: Sparkles,
  board: ListChecks,
  note: NotebookPen,
  snippets: ClipboardList,
  tidy: WandSparkles,
  vault: LockKeyhole,
  log: History,
}
export function Tile({ id }: { id: Id }) {
  const Icon = icons[id]
  return (
    <span aria-hidden className="gl-tile" data-tile={id}>
      <Icon size={17} />
    </span>
  )
}

function useResults(d: Desk) {
  const list = results(d.s, d.query)
  const chosen = list.find((r) => r.id === d.selected) ?? list[0]
  const id = chosen?.id as Id | undefined
  const input = useRef<HTMLInputElement>(null)
  const [open, menu] = useState(false)
  const prefix = useId()
  useLayoutEffect(() => {
    if (!open) input.current?.focus({ preventScroll: true })
  }, [open])
  useLayoutEffect(() => {
    if (!id) return
    const el = document.getElementById(prefix + id)
    if (!el) return
    const parent = el.closest(".gl-list")!
    const mark = parent.querySelector<HTMLElement>(".gl-mark")!
    function position() {
      if (!el) return
      mark.style.transform = "translateY(" + el.offsetTop + "px)"
      mark.style.height = el.offsetHeight + "px"
      if (el === parent.querySelector("[role=option]")) parent.scrollTop = 0
      else el.scrollIntoView?.({ block: "nearest" })
    }
    // The first selection has no previous row to animate from.
    const first = !mark.style.transform
    if (first) mark.style.transition = "none"
    position()
    if (first) {
      mark.getBoundingClientRect()
      mark.style.removeProperty("transition")
    }
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(position)
    observer.observe(parent)
    observer.observe(el)
    return () => observer.disconnect()
  }, [id, d.query, d.s, d.t, prefix])
  function update(q: string) {
    d.search(q)
    d.notify(null)
    d.select(results(d.s, q)[0]?.id ?? "extract")
  }
  function navigate(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing || open) return
    const k = e.key
    if (e.altKey) {
      const found = assigned(d.s, Number(e.code.replace("Digit", "")))
      if (found) {
        e.preventDefault()
        d.run(found)
      }
      return
    }
    if (!id) return
    const idx = list.indexOf(chosen)
    const offsets: Record<string, number> = {
      ArrowDown: idx + 1,
      ArrowUp: idx - 1,
      Home: 0,
      End: list.length - 1,
    }
    if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === "k") {
      e.preventDefault()
      menu(true)
    } else if (k === "Enter") {
      e.preventDefault()
      d.run(id)
    } else if (k in offsets && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault()
      d.select(list[(offsets[k] + list.length) % list.length].id)
    }
  }
  return { input, update, navigate, list, id, prefix, open, menu }
}
type View = ReturnType<typeof useResults>

function Actions({ desk: d, v, id }: { desk: Desk; v: View; id: Id }) {
  const { t, s } = d
  const pinned = s.pins.includes(id)
  const flip = () => {
    d.select(id)
    d.dispatch({ type: "pin", id })
    d.notify(pinned ? "unpinned" : "pinned")
  }
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        iconOnly
        aria-label={pinned ? t.unpin : t.pin}
        title={pinned ? t.unpin : t.pin}
        onClick={flip}
      >
        <Star size={16} fill={pinned ? "currentColor" : "none"} />
      </Button>
      <Button size="sm" className="gl-run" variant="ghost" onClick={() => d.run(id)}>
        {meta[id][0] === "ai" ? t.preview : t.open}
        <CornerDownLeft aria-hidden size={14} />
      </Button>
      <i />
      <Button
        size="sm"
        variant="ghost"
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+k Control+k"
        aria-expanded={v.open}
        onClick={() => v.menu(true)}
      >
        {t.actions}
        <KeyboardShortcut
          keys={[typeof navigator !== "undefined" && /Mac/.test(navigator.platform) ? "⌘" : "Ctrl", "K"]}
        />
      </Button>
      <CommandPalette
        className="gl-palette"
        open={v.open}
        onOpenChange={v.menu}
        title={t.actionFor + " " + t[id]}
        placeholder={t.filter}
        closeLabel={t.close}
        empty={t.noAction}
        items={[
          {
            id: "go",
            label: t.try + " · " + t[id],
            group: t[id],
            icon: <ArrowUpRight size={16} />,
            onSelect: () => d.run(id),
          },
          { id: "pin", label: pinned ? t.unpin : t.pin, icon: <Pin size={16} />, onSelect: flip },
          {
            id: "bind",
            label: t.bind,
            icon: <Keyboard size={16} />,
            onSelect: () => {
              d.select(id)
              d.show("bind")
            },
          },
          ...(s.recent.includes(id)
            ? [
                {
                  id: "forget",
                  label: t.forget,
                  icon: <X size={16} />,
                  onSelect: () => {
                    d.dispatch({ type: "forget" as const, id })
                    d.notify("forgot")
                  },
                },
              ]
            : []),
        ]}
      />
    </>
  )
}

function Rows({ desk: d, v }: { desk: Desk; v: View }) {
  const { s, t } = d
  return (
    <div id={v.prefix} className="gl-list" role="listbox" aria-label={t.results}>
      {!!v.id && <div className="gl-mark" aria-hidden />}
      {v.list.map(({ id, group }, i) => {
        const [kind, detail] = meta[id]
        const hotkey = s.keys[id]
        return (
          <div className="gl-item" key={id} role="presentation">
            {group !== v.list[i - 1]?.group && (
              <div className="gl-group" aria-hidden>
                {t[group]}
              </div>
            )}
            <div
              id={v.prefix + id}
              role="option"
              aria-description={t[group]}
              aria-selected={id === v.id}
              aria-keyshortcuts={hotkey ? "Alt+" + hotkey : undefined}
              onPointerMove={(e) => {
                if (e.pointerType === "mouse" && (e.movementX || e.movementY)) d.select(id)
              }}
              onClick={() => d.run(id)}
            >
              <Tile id={id} />
              <b>{t[id]}</b>
              <span className="gl-sub">{t[detail]}</span>
              <span className="gl-kind">{t[kind]}</span>
              {hotkey && <KeyboardShortcut keys={["Alt", String(hotkey)]} />}
            </div>
          </div>
        )
      })}
    </div>
  )
}
export function Launcher(d: Desk) {
  const v = useResults(d)
  const { s, t } = d
  const canUndo = !!s.past.length
  return (
    <>
      <div className="gl-top">
        <SearchField
          ref={v.input}
          role="combobox"
          aria-label={t.search}
          placeholder={t.search}
          aria-expanded="true"
          aria-autocomplete="list"
          aria-controls={v.prefix}
          aria-activedescendant={v.id ? v.prefix + v.id : undefined}
          maxLength={80}
          value={d.query}
          onValueChange={v.update}
          clearLabel={t.clear}
          onKeyDown={v.navigate}
        />
        {d.query ? (
          <span className="gl-counter">{v.list.length}</span>
        ) : (
          <span className="gl-project">
            <FilePenLine size={14} />
            {t.brief}
          </span>
        )}
      </div>
      <div className="gl-body">
        <Rows desk={d} v={v} />
        {!v.id && (
          <div className="gl-empty" role="status">
            <SearchX size={30} />
            <strong>{t.empty}</strong>
            <span>{t.hint}</span>
          </div>
        )}
      </div>
      <footer className="gl-foot">
        <span role="status" className="gl-status">
          {d.notice ? String(t[d.notice]) : null}
        </span>
        {!d.notice && !canUndo && (
          <span className="gl-nav">
            <KeyboardShortcut keys={["↑", "↓"]} />
            {t.move}
          </span>
        )}
        {canUndo && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              d.undo()
              v.input.current?.focus()
            }}
          >
            <Undo2 size={14} />
            {t.undo}
          </Button>
        )}
        <span className="gl-fill" />
        {v.id && <Actions desk={d} v={v} id={v.id} />}
      </footer>
    </>
  )
}
