"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { LiveRegion } from "../foundations/content.js"

export interface AudioRecorderProps {
  onRecording: (recording: Blob) => void
  disabled?: boolean
  mimeType?: string
}
type RecorderState = "idle" | "requesting" | "recording" | "stopping"
function release(stream?: MediaStream) {
  stream?.getTracks().forEach((track) => track.stop())
}
export function AudioRecorder(props: AudioRecorderProps) {
  // A disabled recorder must relinquish its stream, including pending permission requests.
  return (
    <AdaptiveHeight>
      <RecordingSession key={props.disabled ? "disabled" : "enabled"} {...props} />
    </AdaptiveHeight>
  )
}

function RecordingSession({ onRecording, disabled, mimeType }: AudioRecorderProps) {
  const active = useRef(true)
  const session = useRef<{ stream: MediaStream; recorder: MediaRecorder } | null>(null)
  const requesting = useRef(false)
  const callback = useRef(onRecording)
  const [state, setState] = useState<RecorderState>("idle")
  const [error, setError] = useState("")
  useEffect(() => {
    callback.current = onRecording
  }, [onRecording])
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      const current = session.current
      session.current = null
      if (current?.recorder.state === "recording") current.recorder.stop()
      release(current?.stream)
    }
  }, [])
  async function start() {
    if (disabled || requesting.current || session.current) return
    setError("")
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Recording is unavailable in this browser.")
      return
    }
    requesting.current = true
    setState("requesting")
    let stream: MediaStream | undefined
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!active.current) {
        release(stream)
        return
      }
      const options = mimeType && MediaRecorder.isTypeSupported(mimeType) ? { mimeType } : undefined
      const recorder = new MediaRecorder(stream, options)
      const current = { recorder, stream }
      session.current = current
      const chunks: Blob[] = []
      // start() can return before the encoder is ready to produce playable audio.
      recorder.addEventListener(
        "start",
        () => {
          if (session.current === current && recorder.state === "recording") setState("recording")
        },
        { once: true },
      )
      recorder.addEventListener("dataavailable", (event) => {
        if (session.current === current && event.data.size) chunks.push(event.data)
      })
      recorder.addEventListener(
        "stop",
        () => {
          if (session.current !== current) return
          session.current = null
          release(current.stream)
          if (!active.current) return
          setState("idle")
          if (chunks.length)
            callback.current(new Blob(chunks, { type: recorder.mimeType || chunks[0].type }))
          else setError("The recording did not contain audio.")
        },
        { once: true },
      )
      recorder.addEventListener(
        "error",
        () => {
          if (session.current !== current) return
          session.current = null
          release(current.stream)
          if (active.current) {
            setState("idle")
            setError("The recorder stopped unexpectedly.")
          }
        },
        { once: true },
      )
      recorder.start()
    } catch (cause) {
      release(stream)
      session.current = null
      if (active.current) {
        setState("idle")
        setError(
          cause instanceof DOMException && cause.name === "NotAllowedError"
            ? "Microphone access was denied."
            : "The microphone could not be started.",
        )
      }
    } finally {
      requesting.current = false
    }
  }
  function stop() {
    const recorder = session.current?.recorder
    if (!recorder || recorder.state !== "recording") return
    setState("stopping")
    recorder.stop()
  }
  return (
    <div className="limo-recorder">
      {state === "recording" ? (
        <Button size="sm" variant="danger" onClick={stop}>
          Stop recording
        </Button>
      ) : (
        <Button size="sm" loading={state !== "idle"} disabled={disabled} onClick={start}>
          Record audio
        </Button>
      )}
      <LiveRegion>
        {state === "recording" ? "Recording" : state === "requesting" ? "Requesting microphone access" : ""}
      </LiveRegion>
      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export type VoiceState = "idle" | "listening" | "thinking" | "speaking" | "error"
const names = {
  idle: "Ready",
  listening: "Listening",
  thinking: "Thinking",
  speaking: "Speaking",
  error: "Error",
}
export interface VoiceActivityIndicatorProps {
  state: VoiceState
  level?: number
  label?: string
}
export function VoiceActivityIndicator({
  state,
  level = 0,
  label = names[state],
}: VoiceActivityIndicatorProps) {
  const normalized = Number.isFinite(level) ? Math.min(1, Math.max(0, level)) : 0
  return (
    <div className="limo-voice-activity" data-state={state}>
      <div className="limo-voice-bars" aria-hidden="true">
        {[0.5, 0.82, 1, 0.72, 0.48].map((weight, index) => (
          <span
            key={index}
            style={
              {
                "--limo-voice-level": Math.max(0.16, normalized * weight),
              } as CSSProperties
            }
          />
        ))}
      </div>
      <LiveRegion>{label}</LiveRegion>
    </div>
  )
}

export interface VoiceConversationProps extends VoiceActivityIndicatorProps {
  onStart: () => void
  onStop: () => void
  error?: string
}
export function VoiceConversation({ state, onStart, onStop, error, ...props }: VoiceConversationProps) {
  const activeState = state !== "idle" && state !== "error"
  const conversation = (
    <div className="limo-voice-conversation">
      <VoiceActivityIndicator state={state} {...props} />
      <Button
        variant={activeState ? "secondary" : "primary"}
        size="sm"
        onClick={activeState ? onStop : onStart}
      >
        {activeState ? "End conversation" : "Start conversation"}
      </Button>
      {error && <p role="alert">{error}</p>}
    </div>
  )
  return <AdaptiveHeight>{conversation}</AdaptiveHeight>
}
export interface TranscriptLine {
  id: string
  speaker: string
  text: string
  provisional?: boolean
}
export function LiveTranscript({
  lines,
  label = "Live transcript",
}: {
  lines: readonly TranscriptLine[]
  label?: string
}) {
  const last = [...lines].reverse().find((line) => !line.provisional)
  return (
    <section aria-label={label} className="limo-transcript">
      <AdaptiveHeight>
        <ol>
          {lines.map(({ id, speaker, text, provisional }) => (
            <li key={id} data-provisional={provisional || undefined}>
              <strong>{speaker}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        {lines.length === 0 && <p>No speech yet.</p>}
      </AdaptiveHeight>
      <LiveRegion visuallyHidden>{last ? last.speaker + ": " + last.text : ""}</LiveRegion>
    </section>
  )
}
