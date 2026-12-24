"use client"

import { useLimoLocale, type LimoLocale } from "../locale.js"

import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type PointerEvent,
  type SyntheticEvent,
} from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"

function positive(value: number) {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}
function clamp(value: number, max: number, min = 0) {
  return Math.max(min, Math.min(positive(value), max))
}
function elapsed(time: number) {
  const seconds = Math.floor(positive(time))
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0")
}

const en = {
  "Download ": "Download ",
  "Playback position": "Playback position",
  " of ": " of ",
  Chapters: "Chapters",
  " seek": " seek",
  " audio": " audio",
  "Preview unavailable": "Preview unavailable",
  "Trim start": "Trim start",
  "Trim end": "Trim end",
  "Pause selection": "Pause selection",
  "Play selection": "Play selection",
  "Apply trim": "Apply trim",
}
const copy = {
  en,
  "zh-CN": {
    "Download ": "下载 ",
    "Playback position": "播放位置",
    " of ": " / ",
    Chapters: "章节",
    " seek": " 跳转进度",
    " audio": " 音频",
    "Preview unavailable": "预览不可用",
    "Trim start": "裁剪起点",
    "Trim end": "裁剪终点",
    "Pause selection": "暂停所选片段",
    "Play selection": "播放所选片段",
    "Apply trim": "应用裁剪",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

export interface MediaCaption {
  src: string
  language: string
  label: string
  default?: boolean
}
export interface MediaPlayerProps {
  kind: "audio" | "video"
  src: string
  label: string
  poster?: string
  captions?: readonly MediaCaption[]
  preload?: ComponentPropsWithoutRef<"audio">["preload"]
}
export function MediaPlayer({ kind, src, label, poster, captions, preload = "none" }: MediaPlayerProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  if (kind === "audio") {
    return (
      <audio className="limo-media-element" src={src} aria-label={label} controls preload={preload}>
        <a href={src}>
          {m["Download "]}
          {label}
        </a>
      </audio>
    )
  }
  return (
    <video
      className="limo-media-element"
      src={src}
      aria-label={label}
      poster={poster}
      controls
      preload={preload}
      playsInline
    >
      {captions?.map((track) => (
        <track
          key={track.src}
          kind="captions"
          src={track.src}
          srcLang={track.language}
          label={track.label}
          default={track.default}
        />
      ))}
      <a href={src}>
        {m["Download "]}
        {label}
      </a>
    </video>
  )
}

export interface Chapter {
  label: string
  start: number
}
export interface ChapterScrubberProps {
  duration: number
  time: number
  chapters?: readonly Chapter[]
  onSeek: (time: number) => void
  label?: string
}
export function ChapterScrubber({ duration, time, chapters = [], onSeek, label }: ChapterScrubberProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const length = positive(duration)
  const current = clamp(time, length)
  const visible = chapters
    .filter(({ start }) => Number.isFinite(start) && start >= 0 && start <= length)
    .slice()
    .sort((a, b) => a.start - b.start)
  const chapter = visible.reduce<Chapter | undefined>(
    (result, next) => (next.start <= current ? next : result),
    undefined,
  )
  return (
    <div className="limo-media-controls">
      <label>
        {label ?? m["Playback position"]}
        <input
          type="range"
          min={0}
          max={length || 1}
          value={current}
          step="any"
          disabled={length === 0}
          aria-valuetext={elapsed(current) + m[" of "] + elapsed(length)}
          onChange={(event) => onSeek(event.currentTarget.valueAsNumber)}
        />
      </label>
      <span aria-hidden="true">
        {elapsed(current)} / {elapsed(length)}
      </span>
      {visible.length > 0 && (
        <ul className="limo-media-chapters" aria-label={m.Chapters}>
          {visible.map((item, index) => (
            <li key={index}>
              <Button
                size="sm"
                variant="secondary"
                aria-current={item === chapter ? "true" : undefined}
                title={elapsed(item.start)}
                onClick={() => onSeek(item.start)}
              >
                {item.label}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export interface WaveformPlayerProps {
  label: string
  src: string
  samples: readonly number[]
}
function wavePosition(element: HTMLAudioElement) {
  const duration = element.error ? 0 : positive(element.duration)
  return {
    time: clamp(element.currentTime, duration),
    duration,
    canSeek: duration > 0 && element.seekable.length > 0,
  }
}

function previewWavePosition(event: PointerEvent<HTMLInputElement>) {
  const input = event.currentTarget
  const { left, width } = input.getBoundingClientRect()
  if (!width) return
  const offset = clamp((event.clientX - left) / width, 1)
  const fromStart = getComputedStyle(input).direction === "rtl" ? 1 - offset : offset
  input.parentElement?.style.setProperty("--limo-wave-preview", fromStart * 100 + "%")
}

function WaveformPlayback({ label, src, samples }: WaveformPlayerProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const audio = useRef<HTMLAudioElement>(null)
  const [position, setPosition] = useState({ time: 0, duration: 0, canSeek: false })

  useEffect(() => {
    // Server-rendered audio can finish loading metadata before hydration.
    const element = audio.current
    if (element && element.duration > 0) setPosition(wavePosition(element))
  }, [])

  function syncEvent(event: SyntheticEvent<HTMLAudioElement>) {
    setPosition(wavePosition(event.currentTarget))
  }
  function seek(time: number) {
    const element = audio.current
    if (!element) return
    const { duration, canSeek } = wavePosition(element)
    if (!canSeek || !Number.isFinite(time)) return
    element.currentTime = clamp(time, duration)
    setPosition(wavePosition(element))
  }
  function seekWithKey(event: KeyboardEvent<HTMLInputElement>) {
    const element = audio.current
    if (!element || event.altKey || event.ctrlKey || event.metaKey) return
    let time = element.currentTime
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight": {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl"
        time += (event.key === "ArrowRight") !== rtl ? 5 : -5
        break
      }
      case "ArrowUp":
        time += 5
        break
      case "ArrowDown":
        time -= 5
        break
      case "PageUp":
        time += 15
        break
      case "PageDown":
        time -= 15
        break
      case "Home":
        time = 0
        break
      case "End":
        time = element.duration
        break
      default:
        return
    }
    event.preventDefault()
    seek(time)
  }
  const wave =
    samples.length > 160 ? samples.filter((_, i) => i % Math.ceil(samples.length / 160) === 0) : samples
  return (
    <div className="limo-wave-player" role="group" aria-label={label}>
      {wave.length > 0 && (
        <div className="limo-wave-bars">
          <input
            type="range"
            min={0}
            max={position.duration}
            value={position.time}
            step="any"
            disabled={!position.canSeek}
            aria-label={label + m[" seek"]}
            aria-valuetext={elapsed(position.time) + m[" of "] + elapsed(position.duration)}
            onChange={(event) => seek(event.currentTarget.valueAsNumber)}
            onKeyDown={seekWithKey}
            onPointerMove={previewWavePosition}
          />
          {wave.map((sample, i) => (
            <span
              key={i}
              aria-hidden="true"
              data-played={
                (position.duration > 0 && i / wave.length < position.time / position.duration) || undefined
              }
              style={{ height: Math.max(0.07, clamp(sample, 1)) * 100 + "%" }}
            />
          ))}
        </div>
      )}
      <audio
        className="limo-media-element"
        ref={audio}
        src={src}
        controls
        aria-label={label + m[" audio"]}
        preload={wave.length > 0 ? "metadata" : "none"}
        onTimeUpdate={syncEvent}
        onLoadedMetadata={syncEvent}
        onLoadedData={syncEvent}
        onProgress={syncEvent}
        onCanPlay={syncEvent}
        onDurationChange={syncEvent}
        onSeeking={syncEvent}
        onSeeked={syncEvent}
        onEmptied={syncEvent}
        onError={syncEvent}
      />
    </div>
  )
}

export function WaveformPlayer(props: WaveformPlayerProps) {
  return <WaveformPlayback key={props.src} {...props} />
}

export interface TrimRange {
  start: number
  end: number
}
export interface AudioTrimProps {
  duration: number
  value?: TrimRange
  defaultValue?: TrimRange
  onValueChange?: (range: TrimRange) => void
  onApply?: (range: TrimRange) => void
  src?: string
}
export function AudioTrim({ duration, value, defaultValue, onValueChange, onApply, src }: AudioTrimProps) {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const length = positive(duration)
  const [local, setLocal] = useState(defaultValue)
  const [error, setError] = useState(false)
  const [playing, setPlaying] = useState(false)
  const preview = useRef<HTMLAudioElement>(null)
  const range = value ?? local ?? { start: 0, end: length }
  const end = clamp(range.end, length)
  const start = clamp(range.start, end)
  function change(next: TrimRange) {
    if (value === undefined) setLocal(next)
    onValueChange?.(next)
  }
  useEffect(() => {
    const element = preview.current
    if (!element) return
    return () => {
      if (!element.paused) element.pause()
    }
  }, [src, start, end])

  useEffect(() => {
    const element = preview.current
    if (!playing || !element) return
    let frame: number
    const monitor = () => {
      if (element.currentTime >= end) {
        element.pause()
        return
      }
      if (!element.paused) frame = requestAnimationFrame(monitor)
    }
    frame = requestAnimationFrame(monitor)
    return () => cancelAnimationFrame(frame)
  }, [playing, end])

  async function togglePreview() {
    const element = preview.current
    if (!element) return
    if (!element.paused) {
      element.pause()
      return
    }
    setError(false)
    try {
      if (element.currentTime < start || element.currentTime >= end) element.currentTime = start
      await element.play()
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === "AbortError")) setError(true)
    }
  }
  const controls = (
    <div className="limo-media-controls">
      <label>
        {m["Trim start"]}
        <input
          type="range"
          step="any"
          min={0}
          max={end || 1}
          value={start}
          disabled={end === 0}
          aria-valuetext={elapsed(start)}
          onChange={(event) => change({ start: event.currentTarget.valueAsNumber, end })}
        />
      </label>
      <label>
        {m["Trim end"]}
        <input
          type="range"
          step="any"
          min={start}
          max={length || 1}
          value={end}
          disabled={length === start}
          aria-valuetext={elapsed(end)}
          onChange={(event) => change({ start, end: event.currentTarget.valueAsNumber })}
        />
      </label>
      <output>
        {elapsed(start)} – {elapsed(end)}
      </output>
      {src && (
        <audio
          hidden
          ref={preview}
          src={src}
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
          onTimeUpdate={(event) => {
            if (event.currentTarget.currentTime >= end) event.currentTarget.pause()
          }}
        />
      )}
      <div className="limo-media-actions">
        {src && (
          <Button size="sm" variant="secondary" disabled={end <= start} onClick={togglePreview}>
            {playing ? m["Pause selection"] : m["Play selection"]}
          </Button>
        )}
        {onApply && (
          <Button size="sm" disabled={end <= start} onClick={() => onApply({ start, end })}>
            {m["Apply trim"]}
          </Button>
        )}
      </div>
      {error && <p role="alert">{m["Preview unavailable"]}</p>}
    </div>
  )
  return <AdaptiveHeight>{controls}</AdaptiveHeight>
}
