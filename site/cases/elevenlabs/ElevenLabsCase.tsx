import { useState, useCallback, useEffect, useRef } from "react"
import { AudioLines, ArrowDown, ArrowUp, ChevronRight, Disc3, Info, Plus, WandSparkles } from "lucide-react"
import { Button, Dialog, Textarea } from "@limo-ui/react"
import { useLocale, type Locale } from "../../i18n"
import {
  active,
  change,
  create,
  dirty,
  initial,
  issue,
  move,
  name,
  script,
  seconds,
  type Action,
  type Cue,
} from "./model"
import { copy, type Copy } from "./copy"
import { Inspector } from "./Inspector"
import { SoundDeck } from "./SoundDeck"
import "./sonora.css"

type Sender = (id: number, action: Action) => void
function Job({ cue, update }: { cue: Cue; update: Sender }) {
  const { id, step, run } = cue
  useEffect(() => {
    if (!step) return
    const timer = window.setTimeout(() => update(id, { type: "step", run }), 620)
    return () => window.clearTimeout(timer)
  }, [id, step, run, update])
  return null
}
function Cover() {
  return (
    <svg className="sn-cover" aria-hidden="true" viewBox="0 0 240 164" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="sn-haze" x2="0" y2="1">
          <stop stopColor="#3a5469" />
          <stop offset=".7" stopColor="#dd987e" />
          <stop offset="1" stopColor="#ffc77d" />
        </linearGradient>
      </defs>
      <path fill="url(#sn-haze)" d="M0 0H240V164H0z" />
      <circle cx="157" cy="65" r="24" fill="#ffda9e" />
      <path fill="#6e6570" d="m0 57 34 4 100 39 92-32 14 7v45H0Z" />
      <path fill="#354553" d="M0 80h25V66h8v-6h2v6h4v19h22v6h5v-8h7v9h24v6h66l77-19v66H0Z" />
      <path fill="#203747" d="M0 99h240v65H0z" />
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d={"M" + (142 - (i % 5) * 7) + " " + (102 + i * 4) + "h" + (22 + (i % 4) * 13)}
          stroke="#ffd8a5"
          opacity={0.8 - i * 0.045}
        />
      ))}
      <path fill="#0c2330" d="M48 122h79l-8 8H56Zm12-2v-12h47v6h10v6zM68 106v-5h14v5z" />
      <path stroke="#ffd195" strokeWidth="3" strokeDasharray="4 3" d="M64 113h40m-40 5h50" />
    </svg>
  )
}
function status(cue: Cue, t: Copy) {
  if (cue.phase === "running") return t.run + " " + cue.step * 24 + "%"
  if (cue.phase === "failed") return t.retry
  if (cue.phase === "canceled") return t.canceled
  return !active(cue) ? t.draft : dirty(cue) ? t.edited : t.saved
}
export function ElevenLabsCase({ locale: override }: { locale?: Locale } = {}) {
  const site = useLocale()
  const locale = override ?? site.locale
  const t = copy[locale]
  const [list, write] = useState(initial)
  const [id, select] = useState(1)
  const [history, setHistory] = useState(false)
  const [mix, setMix] = useState<Int16Array | null>(null)
  const index = list.findIndex((c) => c.id === id)
  const cue = list[index]
  const update = useCallback<Sender>(
    (target, a) => write((all) => all.map((c) => (target === c.id ? change(c, a) : c))),
    [],
  )
  const scroll = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const [quick, reveal] = useState(false)
  useEffect(() => {
    if (!quick) return
    const target = scroll.current?.querySelector<HTMLButtonElement>(".sn-render")
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: "center" })
    reveal(false)
  }, [quick])
  useEffect(() => {
    const rail = scroll.current?.querySelector<HTMLElement>(".sn-list")
    const selected = rail?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!rail || !selected) return
    const bounds = rail.getBoundingClientRect(),
      box = selected.getBoundingClientRect()
    if (box.right > bounds.right || box.left < bounds.left)
      rail.scrollLeft += box.left - bounds.left - (bounds.width - box.width) / 2
  }, [id, index])
  const [jump, focus] = useState(false)
  useEffect(() => {
    if (jump) {
      input.current?.focus({ preventScroll: true })
      input.current?.scrollIntoView({ block: "nearest" })
      focus(false)
    }
  }, [jump])
  function send(a: Action) {
    if (a.type === "restore") setHistory(false)
    setMix(null)
    update(id, a.type === "start" ? { ...a, input: script(id, cue.draft, t) } : a)
  }
  function show(on: boolean) {
    setHistory(on)
    if (!on && cue.current !== cue.preview) send({ type: "listen", id: cue.current })
  }
  function choose(next: number, edit = false) {
    if (cue.current !== cue.preview) update(id, { type: "listen", id: cue.current })
    select(next)
    setHistory(false)
    setMix(null)
    focus(edit)
  }
  function add() {
    const next = create(list.length + 1)
    write([...list, next])
    choose(next.id, true)
  }
  const text = cue.input ?? script(id, cue.draft, t)
  return (
    <div className="sn-case" lang={locale}>
      {list.map((c) => (
        <Job key={c.id} cue={c} update={update} />
      ))}
      <header className="sn-head">
        <div className="sn-brand">
          <AudioLines size={24} />
          Sonora
        </div>
        <div className="sn-path">
          <span>{t.tag}</span>
          <ChevronRight size={15} />
          <strong>{t.project}</strong>
        </div>
        <Dialog
          title={t.details}
          description={t.inspired}
          trigger={
            <Button variant="ghost" size="sm">
              <Info size={14} />
              {t.local}
            </Button>
          }
        >
          <p>{t.about}</p>
          <p>{t.mixNote}</p>
        </Dialog>
      </header>
      <div className="sn-work" ref={scroll}>
        <aside className="sn-rail" aria-label={t.clips}>
          <Cover />
          <div className="sn-project">
            <strong>{t.project}</strong>
            <small>{t.tag} · 24 kHz</small>
          </div>
          <div className="sn-heading">
            <h2>
              {t.clips} · {list.length}
            </h2>
            <Button
              iconOnly
              variant="ghost"
              size="sm"
              aria-label={t.add}
              title={t.add}
              disabled={list.length >= 6}
              onClick={add}
            >
              <Plus size={16} />
            </Button>
          </div>
          <div className="sn-list">
            {list.map((c, i) => {
              const take = active(c)
              return (
                <button
                  key={c.id}
                  title={name(c.id, t)}
                  aria-pressed={id === c.id}
                  onClick={() => choose(c.id, true)}
                >
                  <span className="sn-number">0{i + 1}</span>
                  <span>{name(c.id, t)}</span>
                  <small>
                    {c.phase === "running"
                      ? c.step * 24 + "%"
                      : take
                        ? seconds(take).toFixed(1) + t.seconds
                        : "—"}
                  </small>
                </button>
              )
            })}
          </div>
        </aside>
        <section className="sn-script">
          <div className="sn-heading">
            <h1>{t.script}</h1>
            <Button
              variant="ghost"
              className="sn-jump"
              disabled={!!issue(cue.draft) || cue.phase === "running"}
              onClick={() => {
                setHistory(false)
                send({ type: "start" })
                reveal(true)
              }}
            >
              <WandSparkles size={15} />
              {cue.phase === "running" ? t.run : t.quick}
            </Button>
            <span className="sn-label">{t.inspired}</span>
          </div>
          {list.map((c, i) => (
            <article key={c.id} data-active={id === c.id} className="sn-block">
              <div className="sn-line">
                <span className="sn-orb" data-sound={c.draft.sound} />
                <strong>{t[c.draft.sound]}</strong>
                <small>{status(c, t)}</small>
                {id === c.id && (
                  <div className="sn-order">
                    <Button
                      iconOnly
                      variant="ghost"
                      size="sm"
                      title={t.moveUp}
                      aria-label={t.moveUp}
                      disabled={!i}
                      onClick={() => write(move(list, id, -1))}
                    >
                      <ArrowUp size={15} />
                    </Button>
                    <Button
                      iconOnly
                      variant="ghost"
                      size="sm"
                      title={t.moveDown}
                      aria-label={t.moveDown}
                      disabled={i === list.length - 1}
                      onClick={() => write(move(list, id, 1))}
                    >
                      <ArrowDown size={15} />
                    </Button>
                  </div>
                )}
              </div>
              {id === c.id ? (
                <>
                  <Textarea
                    ref={input}
                    rows={2}
                    placeholder={t.addHint}
                    aria-label={t.script + " · " + name(id, t)}
                    value={text}
                    readOnly={cue.phase === "running"}
                    onValueChange={(value) => {
                      setHistory(false)
                      send({ type: "edit", patch: { text: value, fixture: false } })
                    }}
                  />
                  <div className="sn-count">{text.length} / 240</div>
                </>
              ) : (
                <button className="sn-read" onClick={() => choose(c.id, true)}>
                  {script(c.id, c.draft, t) || t.addHint}
                </button>
              )}
            </article>
          ))}
          <p className="sn-note">
            <Disc3 size={16} />
            {t.about}
          </p>
        </section>
        <Inspector cue={cue} history={history} show={show} send={send} t={t} />
      </div>
      <SoundDeck list={list} cue={cue} send={send} mix={mix} setMix={setMix} t={t} />
    </div>
  )
}
