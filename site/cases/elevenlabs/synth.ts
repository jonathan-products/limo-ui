import type { TrimRange } from "@limo-ui/react"

export const rate = 24000
export const sounds = ["reed", "glass", "felt"] as const
export type Sound = (typeof sounds)[number]
export type Settings = { text: string; fixture?: boolean; sound: Sound; speed: number; color: number }
const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19]
const voices = { reed: [0.04, 2.4, 3], glass: [0.009, 3.6, 4.02], felt: [0.016, 5, 2] }
const tau = Math.PI * 2
// A short pentatonic score. All text contributes to the sequence, including punctuation.
export function renderPCM({ text, sound, speed, color }: Settings) {
  const letters = Array.from(text.trim(), (c) => c.codePointAt(0)!)
  const bars = Math.min(28, Math.max(8, Math.ceil(letters.length / 6)))
  const beat = 42 / speed
  const seed = letters.reduce((n, c) => (n * 31 + c) % 65521, 7)
  const [attack, decay, partial] = voices[sound]
  const track = new Float32Array(Math.round((bars * beat + 0.85) * rate))
  for (let i = 0; i < bars; i++) {
    const pitch = (seed + letters[Math.floor((i * letters.length) / bars)] + i * 7) % scale.length
    const hz = 220 * 2 ** (scale[i === bars - 1 ? 0 : pitch] / 12)
    const offset = Math.round(i * beat * rate)
    const length = Math.min(track.length - offset, Math.round(1.25 * rate))
    const gain = 0.32 + ((seed + i * 13) % 7) * 0.026
    for (let j = 0; j < length; j++) {
      const t = j / rate,
        phase = tau * hz * t
      const envelope = Math.min(1, t / attack, (length - 1 - j) / 600) * Math.exp(-decay * t)
      const shimmer = Math.sin(phase * partial) * color * 0.0045 * Math.exp(-4 * t)
      const tone = Math.sin(phase) + shimmer + 0.13 * Math.sin(phase * 1.004)
      const bass = i % 4 === 0 ? 0.22 * Math.sin(tau * 110 * t) * Math.sin((Math.PI * j) / length) : 0
      track[offset + j] += gain * envelope * tone + bass
    }
  }
  return Int16Array.from(track, (v) => Math.round(30000 * Math.tanh(v)))
}
export function peaks(data: Int16Array) {
  return Array.from({ length: 112 }, (_, i) => {
    let peak = 0
    for (let j = Math.floor((i * data.length) / 112); j < Math.floor(((i + 1) * data.length) / 112); j++)
      peak = Math.max(peak, Math.abs(data[j]))
    return Math.min(1, peak / 24576)
  })
}
export function slice(data: Int16Array, range: TrimRange) {
  const cut = data.slice(Math.round(range.start * rate), Math.round(range.end * rate))
  return cut.map((value, i) => Math.round(value * Math.min(1, i / 120, (cut.length - 1 - i) / 120)))
}
export function concat(parts: Int16Array[]) {
  const audio = new Int16Array(parts.reduce((length, part) => length + part.length, 0))
  let offset = 0
  for (const part of parts) {
    audio.set(part, offset)
    offset += part.length
  }
  return audio
}
// A fresh little-endian PCM container for each audition or download.
export function encode(pcm: Int16Array) {
  const buffer = new ArrayBuffer(44 + pcm.byteLength)
  const view = new DataView(buffer)
  function tag(start: number, s: string) {
    for (let i = 0; i < s.length; i++) view.setUint8(start + i, s.charCodeAt(i))
  }
  tag(0, "RIFF")
  view.setUint32(4, 36 + pcm.byteLength, true)
  tag(8, "WAVEfmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  tag(36, "data")
  view.setUint32(40, pcm.byteLength, true)
  pcm.forEach((sample, i) => view.setInt16(44 + 2 * i, sample, true))
  return buffer
}
