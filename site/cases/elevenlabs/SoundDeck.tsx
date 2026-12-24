import { useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { AudioTrim, Button, Dialog, WaveformPlayer, type TrimRange } from "@limo-ui/react"
import { Download, Pause, Play, RotateCcw, Scissors, SkipBack, SkipForward } from "lucide-react"
import { active, dirty, name, shown, validCut, type Action, type Cue } from "./model"
import { concat, encode, peaks, rate } from "./synth"
import type { Copy } from "./copy"

type Props = {
  t: Copy
  cue: Cue
  list: Cue[]
  send: (action: Action) => void
  mix: Int16Array | null
  setMix: (next: Int16Array | null) => void
}
function Transport({
  t,
  pcm,
  title,
  file,
  locked,
  send,
  full,
  refocus,
}: {
  t: Copy
  pcm: Int16Array
  title: string
  file: string
  locked: boolean
  send: Props["send"]
  full: boolean
  refocus: RefObject<boolean>
}) {
  const duration = pcm.length / rate
  const scope = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const play = useRef<HTMLButtonElement>(null)
  const [src, setURL] = useState("")
  const [playing, setPlaying] = useState(false)
  const [time, seek] = useState(0)
  const [error, warn] = useState(false)
  const [open, trim] = useState(false)
  const [range, select] = useState<TrimRange>({ start: 0, end: duration })
  const samples = useMemo(() => peaks(pcm), [pcm])
  useEffect(() => {
    const url = URL.createObjectURL(new Blob([encode(pcm)], { type: "audio/wav" }))
    setURL(url)
    return () => URL.revokeObjectURL(url)
  }, [pcm])
  const audio = () => scope.current?.querySelector("audio")
  useEffect(() => {
    if (src && refocus.current) {
      refocus.current = false
      play.current?.focus()
    }
    const element = audio()
    return () => {
      if (element && !element.paused) element.pause()
    }
  }, [src, refocus])
  function jump(seconds: number) {
    const el = audio()
    if (el) {
      el.currentTime = Math.min(duration, Math.max(0, seconds))
      seek(el.currentTime)
    }
  }
  async function toggle() {
    const el = audio()
    if (!el) return
    if (playing) {
      el.pause()
      return
    }
    warn(false)
    try {
      await el.play()
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) warn(true)
    }
  }
  const ok = validCut(range, duration)
  return (
    <>
      <div className="sn-player">
        <div className="sn-controls">
          <Button iconOnly variant="ghost" aria-label={t.restart} title={t.restart} onClick={() => jump(0)}>
            <RotateCcw size={16} />
          </Button>
          <Button
            iconOnly
            variant="ghost"
            aria-label={t.back}
            title={t.back}
            onClick={() => jump((audio()?.currentTime ?? 0) - 2)}
          >
            <SkipBack size={16} />
          </Button>
          <Button
            iconOnly
            disabled={!src}
            aria-label={playing ? t.pause : t.play}
            className="sn-play"
            ref={play}
            onClick={toggle}
          >
            {playing ? <Pause size={19} fill="currentColor" /> : <Play size={19} fill="currentColor" />}
          </Button>
          <Button
            iconOnly
            variant="ghost"
            aria-label={t.forward}
            title={t.forward}
            onClick={() => jump((audio()?.currentTime ?? 0) + 2)}
          >
            <SkipForward size={16} />
          </Button>
        </div>
        <div
          className="sn-wave"
          ref={scope}
          onTimeUpdateCapture={(e) => seek((e.target as HTMLAudioElement).currentTime)}
          onPlayCapture={() => setPlaying(true)}
          onEndedCapture={() => setPlaying(false)}
          onPauseCapture={() => setPlaying(false)}
          onErrorCapture={() => warn(true)}
        >
          {src && <WaveformPlayer label={title} src={src} samples={samples} />}
          <div className="sn-ruler" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((n) => (
              <span key={n}>{((duration * n) / 4).toFixed(2)}</span>
            ))}
          </div>
        </div>
        <span className="sn-clock">
          {time.toFixed(2)} / {duration.toFixed(2)} {t.seconds}
        </span>
        <div className="sn-export">
          {!full && (
            <Button
              ref={trigger}
              aria-label={t.trim}
              variant="secondary"
              iconOnly
              title={t.trim}
              disabled={locked || !src || duration < 0.25}
              onClick={() => {
                audio()?.pause()
                select({ start: 0, end: duration })
                trim(true)
              }}
            >
              <Scissors size={17} />
            </Button>
          )}
          {src && (
            <a href={src} download={file + ".wav"} aria-label={t.download}>
              <Download size={16} />
              {t.download}
            </a>
          )}
        </div>
      </div>
      {error && <p role="alert">{t.error}</p>}
      <Dialog
        open={open}
        onOpenChange={trim}
        title={t.trim}
        className="sn-cut"
        description={t.trimInfo}
        finalFocus={trigger}
      >
        <strong>{title}</strong>
        <div className="sn-region" aria-hidden="true">
          {samples.map((peak, i) => (
            <i key={i} style={{ height: Math.max(0.035, peak) * 100 + "%" }} />
          ))}
          <div
            style={{
              insetInlineStart: (range.start / duration) * 100 + "%",
              width: ((range.end - range.start) / duration) * 100 + "%",
            }}
          />
        </div>
        <p>
          {range.start.toFixed(2)} – {range.end.toFixed(2)} {t.seconds} · {t.selection}{" "}
          {(range.end - range.start).toFixed(2)} {t.seconds}
        </p>
        {open && (
          <AudioTrim
            duration={duration}
            value={range}
            src={src}
            onValueChange={select}
            onApply={
              ok
                ? (r) => {
                    refocus.current = true
                    trim(false)
                    send({ type: "trim", range: r })
                  }
                : undefined
            }
          />
        )}
        {!ok && <p role="alert">{t.tooShort}</p>}
      </Dialog>
    </>
  )
}
export function SoundDeck({ t, cue, list, send, mix, setMix }: Props) {
  const take = shown(cue)
  const possible = list.every((c) => !!active(c))
  const refocus = useRef(false)
  const pcm = mix ?? take?.pcm
  const preview = cue.current !== cue.preview
  const title = mix ? t.mix : name(cue.id, t) + " · " + t.take + " " + cue.preview
  const file = mix ? "sonora-mix" : "sonora-" + cue.id + "-" + cue.preview
  return (
    <section className="sn-deck" aria-label={t.timeline}>
      <div className="sn-strip">
        <strong data-testid="take">{pcm ? title : t.blank}</strong>
        {!mix && take && <span>{preview ? t.compare : t.applied}</span>}
        <Button
          variant="ghost"
          size="sm"
          disabled={!possible}
          onClick={() => setMix(mix ? null : concat(list.map((c) => active(c)!.pcm)))}
        >
          {mix ? t.one : t.mix}
        </Button>
      </div>
      {pcm && (
        <Transport
          key={file}
          pcm={pcm}
          title={title}
          file={file}
          t={t}
          full={!!mix}
          refocus={refocus}
          locked={preview || dirty(cue) || cue.phase === "running"}
          send={send}
        />
      )}
      {mix ? (
        <p>{t.mixNote}</p>
      ) : !possible ? (
        <p>{t.missing}</p>
      ) : dirty(cue) && take ? (
        <p>{t.trimHint}</p>
      ) : null}
    </section>
  )
}
