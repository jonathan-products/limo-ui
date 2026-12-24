import { Button, Dialog, LimoLocaleProvider } from "@limo-ui/react"
import {
  AudioLines,
  BookOpen,
  ChevronRight,
  Library as Files,
  LockKeyhole,
  Pause,
  Play,
  PlugZap,
  Quote,
  Unplug,
} from "lucide-react"
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { useLocale, type Locale } from "../../i18n"
import { initial, meetings, update, type Dispatch, type Id, type Session } from "./model"
import { words, type Words } from "./words"
import { Library } from "./Library"
import { Notebook } from "./Notebook"
import { RecordingStatus, Transcript, type Target } from "./Transcript"
import "./granola.css"
import "./paper.css"

function Transport({ w, s, send }: { w: Words; s: Session; send: Dispatch }) {
  const off = s.mode === "offline"
  const ended = s.mode === "ended"
  const live = s.mode === "playing"
  const time = meetings[s.id][s.count - 1]?.time ?? "00:00"
  const action = off ? w.recover : live ? w.pause : s.count ? w.resume : w.start
  return (
    <div className="gn-transport" data-mode={s.mode}>
      <div className="gn-state" role="status" tabIndex={-1}>
        <AudioLines size={19} />
        <b>{s.count || live || off ? w[s.mode] : w.ready}</b>
        <time>{time}</time>
      </div>
      {!ended && (
        <>
          <Button
            className="gn-play"
            size="sm"
            onClick={() => send({ type: off ? "recover" : live ? "pause" : "play" })}
          >
            {off ? <PlugZap size={15} /> : live ? <Pause size={14} /> : <Play size={14} />}
            {action}
          </Button>
          {!off && (
            <>
              <Button
                variant="secondary"
                size="sm"
                aria-label={w.next}
                title={w.next}
                iconOnly
                onClick={() => send({ type: "next" })}
              >
                <ChevronRight size={17} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label={w.disconnect}
                title={w.disconnect}
                iconOnly
                onClick={(e) => {
                  e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".gn-play")?.focus()
                  send({ type: "disconnect" })
                }}
              >
                <Unplug size={16} />
              </Button>
            </>
          )}
        </>
      )}
    </div>
  )
}
function Identity({ w }: { w: Words }) {
  return (
    <div className="gn-brand">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="10" fill="currentColor" />
        <path
          d="M7 20h18M10 24h12M8 17a8 8 0 0 1 16 0Z"
          stroke="var(--gn-paper)"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      Daymark
      <Dialog
        className="gn-dialog"
        title={w.privacyTitle}
        trigger={
          <Button variant="ghost" size="sm" aria-label={w.privacy} title={w.privacy}>
            <LockKeyhole size={14} />
            <span>{w.local}</span>
          </Button>
        }
      >
        <div className="gn-privacy">
          <p>{w.privacyText}</p>
          <p>{w.method}</p>
          <small>
            {w.inspired} · {w.local}
          </small>
        </div>
      </Dialog>
    </div>
  )
}
const load = () => ({ pier: initial("pier"), night: initial("night"), audio: initial("audio") })
type Panel = "notes" | "library" | "transcript"
export function GranolaCase({ locale }: { locale?: Locale } = {}) {
  const language = useLocale()
  const w = words[locale ?? language.locale]
  const [books, store] = useState(load)
  const [id, select] = useState<Id>("pier")
  const [panel, show] = useState<Panel>("notes")
  const [target, highlight] = useState<Target>()
  const root = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLButtonElement | null>(null)
  const s = books[id]
  const send = useCallback<Dispatch>(
    (event) => store((prev) => ({ ...prev, [id]: update(prev[id], event) })),
    [id],
  )
  useEffect(() => {
    if (s.mode !== "playing") return
    const timer = window.setInterval(() => send({ type: "tick" }), 3000)
    return () => window.clearInterval(timer)
  }, [send, s.mode])
  function navigate(item: Panel) {
    highlight(undefined)
    show(item)
    if (item === "transcript") {
      requestAnimationFrame(() => {
        const lines = root.current?.querySelectorAll<HTMLButtonElement>(".gn-lines .gn-edit")
        const button = lines?.[lines.length - 1]
        if (button) button.focus()
        else root.current?.querySelector<HTMLElement>(".gn-transcript h3")?.focus()
      })
    }
  }
  function visit(next: Id) {
    if (next !== id && s.mode === "playing") send({ type: "pause" })
    select(next)
    highlight(undefined)
    show("notes")
    source.current = null
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("h2")?.focus())
  }
  function back() {
    highlight(undefined)
    show("notes")
    requestAnimationFrame(() => source.current?.focus())
  }
  useLayoutEffect(() => {
    if (s.mode === "ended" && document.activeElement === document.body)
      root.current?.querySelector<HTMLElement>(".gn-state")?.focus()
  }, [s.mode])
  return (
    <LimoLocaleProvider locale={locale ?? language.locale}>
      <div
        className="gn-case"
        ref={root}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !e.defaultPrevented && root.current?.contains(e.target as Node)) {
            if (target) back()
            else if (panel !== "notes") {
              show("notes")
              root.current.querySelector<HTMLButtonElement>(".gn-tabs button:nth-child(2)")?.focus()
            }
          }
        }}
      >
        <div className="gn-shell" data-panel={panel}>
          <header className="gn-head">
            <Identity w={w} />
            <Transport {...{ w, s, send }} />
          </header>
          <RecordingStatus {...{ w, s }} />
          <div className="gn-tabs">
            {(["library", "notes", "transcript"] as const).map((item, i) => {
              const Icon = [Files, BookOpen, Quote][i]
              return (
                <button
                  key={item}
                  aria-pressed={panel === item}
                  onClick={() => {
                    navigate(item)
                  }}
                >
                  <Icon size={15} />
                  {w[item]}
                </button>
              )
            })}
          </div>
          <div className="gn-layout">
            <Library {...{ w, books, id, visit }} />
            <Notebook
              key={id}
              current={target?.index}
              {...{ w, s, send }}
              cite={(index, button) => {
                source.current = button
                show("transcript")
                highlight({ index })
              }}
            />
            <Transcript
              clear={() => highlight(undefined)}
              key={"lines-" + id}
              {...{ w, s, send, target, back }}
            />
          </div>
        </div>
      </div>
    </LimoLocaleProvider>
  )
}
