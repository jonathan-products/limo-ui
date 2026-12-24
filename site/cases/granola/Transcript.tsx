import { AdaptiveHeight, Button, LiveTranscript } from "@limo-ui/react"
import { ArrowDown, ArrowLeft, Quote, Undo2 } from "lucide-react"
import { useLayoutEffect, useRef } from "react"
import { meetings, people, quote, type Session, type Dispatch } from "./model"
import type { Words } from "./words"
import { Edit } from "./Edit"

export type Target = { index: number }
export function Transcript({
  w,
  s,
  send,
  target,
  back,
  clear,
}: {
  w: Words
  s: Session
  send: Dispatch
  target?: Target
  back: () => void
  clear: () => void
}) {
  const list = useRef<HTMLDivElement>(null)
  const lines = meetings[s.id].slice(0, s.count)
  function locate(index: number) {
    const row = list.current?.querySelector<HTMLElement>('[data-line="' + index + '"]')
    const button = row?.querySelector<HTMLButtonElement>(".gn-edit")
    row?.scrollIntoView?.({ block: "start" })
    button?.focus({ preventScroll: true })
  }
  useLayoutEffect(() => {
    if (target) locate(target.index)
  }, [target])
  useLayoutEffect(() => {
    if (!target && s.mode !== "paused" && list.current && !list.current.contains(document.activeElement))
      list.current.scrollTop = list.current.scrollHeight
  }, [s.count, s.mode, target])
  return (
    <aside className="gn-transcript" aria-label={w.transcript}>
      <header>
        {target ? (
          <Button
            className="gn-back"
            iconOnly
            variant="ghost"
            size="sm"
            aria-label={w.back}
            title={w.back}
            onClick={back}
          >
            <ArrowLeft size={17} />
          </Button>
        ) : (
          <Quote size={17} />
        )}
        <h3 tabIndex={-1}>{w.transcript}</h3>
        <span>
          {s.count} / {meetings[s.id].length}
        </span>
        {s.count > 0 && (
          <Button
            size="sm"
            iconOnly
            variant="ghost"
            aria-label={w.latest}
            title={w.latest}
            onClick={() => {
              clear()
              locate(s.count - 1)
            }}
          >
            <ArrowDown size={16} />
          </Button>
        )}
      </header>
      <div className="gn-lines" ref={list}>
        {!lines.length && <p className="gn-hint">{w.noLines}</p>}
        {lines.map(({ time, speaker }, index) => {
          const corrected = s.corrections[index] !== undefined
          return (
            <article key={time} data-line={index} data-active={target?.index === index || undefined}>
              <div className="gn-row">
                <span className="gn-person" data-person={speaker}>
                  {people[speaker][0]}
                </span>
                <time>{time}</time>
                {corrected && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={w.undo + " " + time}
                    title={w.undo}
                    onClick={(e) => {
                      e.currentTarget.parentElement?.querySelector<HTMLButtonElement>(".gn-edit")?.focus()
                      send({ type: "undo", index })
                    }}
                  >
                    <Undo2 size={13} />
                    <span>{w.edited}</span>
                  </Button>
                )}
                <Edit {...{ w, index, time, send }} text={quote(s, index, w)} />
              </div>
              <LiveTranscript
                label={w.transcript + " " + time}
                lines={[{ id: time, speaker: people[speaker], text: quote(s, index, w) }]}
              />
            </article>
          )
        })}
      </div>
    </aside>
  )
}
export function RecordingStatus({ w, s }: { w: Words; s: Session }) {
  return (
    <AdaptiveHeight>
      {s.mode === "offline" && (
        <p className="gn-error" role="alert">
          {w.lost}
        </p>
      )}
    </AdaptiveHeight>
  )
}
