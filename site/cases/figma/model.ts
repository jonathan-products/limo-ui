import type { Words } from "./words"
export type Frame = "detail" | "explore" | "ride"
export type LayerId =
  | "canvas"
  | "poster"
  | "feature"
  | "stats"
  | "details"
  | "map"
  | "route"
  | "climb"
  | "start"
  | "speed"
  | "intervals"
  | "finish"
export type Point = { x: number; y: number }
export type Layer = Point & { id: LayerId; width: number; height: number; fill: string; radius: number }
export type View = Point & { scale: number }
export const W = 336,
  H = 612,
  GAP = 58
export const colors = {
  lime: "#d5fa63",
  coral: "#ff7358",
  blue: "#91caff",
  violet: "#b4a2fb",
  ink: "#252a25",
  paper: "#f9f9f4",
}
const { lime, ink, paper } = colors
function layer(
  id: LayerId,
  y: number,
  height: number,
  fill: string,
  radius = 16,
  x = 18,
  width = W - 2 * x,
): Layer {
  return { id, x, y, height, width, fill, radius }
}
const canvas = layer("canvas", 0, H, paper, 0, 0)
const designs: Record<Frame, Layer[]> = {
  explore: [
    canvas,
    layer("poster", 88, 258, "#ff9267", 20),
    layer("feature", 360, 78, paper, 8),
    layer("stats", 448, 72, "#eeefe7"),
    layer("details", 538, 54, ink, 27),
  ],
  detail: [
    canvas,
    layer("map", 56, 237, "#243a35", 20),
    layer("route", 305, 68, paper, 10),
    layer("stats", 383, 63, "#eeefe7"),
    layer("climb", 457, 69, "#eff3df", 12),
    layer("start", 538, 54, lime, 27),
  ],
  ride: [
    { ...canvas, fill: "#171d1a" },
    layer("speed", 82, 176, lime, 24),
    layer("intervals", 275, 142, "#2c3830"),
    layer("stats", 433, 76, "#2c3830"),
    layer("finish", 538, 54, "#ff7358", 27),
  ],
}
export function frameSet(frame: Frame): Frame[] {
  return frame === "ride" ? ["ride"] : ["explore", "detail"]
}
export const defaults: Record<Frame, LayerId> = { detail: "start", explore: "poster", ride: "speed" }
export function original(frame: Frame, id: LayerId) {
  return designs[frame].find((l) => l.id === id)!
}
export function archived(frame: Frame, id: LayerId): Layer {
  const item = original(frame, id)
  if (id === "start" || id === "speed") return { ...item, fill: ink, radius: 10 }
  if (id === "map" || id === "details") return { ...item, radius: 8, fill: "#434657" }
  if (id === "poster" || id === "finish") return { ...item, radius: 8, fill: "#b4a2fb" }
  return item
}
export function same(a: Layer, b: Layer) {
  return a.fill === b.fill && a.radius === b.radius
}
export function clamp(n: number, min = 0, max = 1) {
  return Math.max(min, Math.min(n, max))
}
export function locate(layer: Layer, point: Point) {
  return { x: layer.x + point.x * layer.width, y: layer.y + point.y * layer.height }
}
export function project(layer: Layer, p: Point) {
  return { x: clamp((p.x - layer.x) / layer.width), y: clamp((p.y - layer.y) / layer.height) }
}
// Leave room for the canvas navigation, title and the bottom tool strip.
export function gutter(width: number) {
  return width >= 615 ? GAP : Math.max(GAP, width - 350)
}
export function fit(width: number, height: number, count: number) {
  const gap = gutter(width)
  const margin = width >= 615 ? 190 : 166
  return clamp(Math.min((width - 48) / (count * (W + gap) - gap), (height - margin) / H), 0.2, 1.35)
}
export function transform(view: View, point: Point, requested: number) {
  const scale = clamp(requested, 0.2, 2.5)
  return {
    scale,
    x: point.x - ((point.x - view.x) * scale) / view.scale,
    y: point.y - ((point.y - view.y) * scale) / view.scale,
  }
}
export type Note = { body: string; author?: string; key?: keyof Words }
export type Anchor = Point & { target: LayerId }
export type Pin = Anchor & { id: number; notes: Note[]; resolved: boolean }
export type Design = {
  frame: Frame
  layers: Layer[]
  pins: Pin[]
  decision: "pending" | "changes" | "approved"
  feedback: string
  stale: boolean
}
export function initial(frame: Frame): Design {
  const detail = frame === "detail"
  const notes: Note[] = detail
    ? [
        { body: "", key: "seed", author: "Liv Mora" },
        { body: "", key: "follow", author: "Noah Park" },
      ]
    : [{ body: "", key: "crop", author: "Liv Mora" }]
  return {
    frame,
    layers: designs[frame],
    decision: "pending",
    feedback: "",
    stale: false,
    pins:
      frame === "ride"
        ? []
        : [{ id: 1, x: 0.87, y: detail ? 0.24 : 0.6, target: defaults[frame], notes, resolved: !detail }],
  }
}
export type Change =
  | { type: "edit"; id: LayerId; fill?: string; radius?: number }
  | { type: "reset" | "restore"; id: LayerId }
  | { type: "reply"; id: number; body: string }
  | { type: "toggle"; id: number }
  | ({ type: "comment"; body: string } & Anchor)
  | { type: "approve" }
  | { type: "request"; body: string }
function threaded(state: Design, pins: Pin[]): Design {
  return {
    ...state,
    pins,
    decision: state.decision === "approved" && pins.some((p) => !p.resolved) ? "pending" : state.decision,
  }
}
function pending(state: Design): Design {
  return { ...state, decision: "pending", stale: state.stale || state.decision !== "pending" }
}
export function apply(state: Design, action: Change): Design {
  if ("body" in action && (!action.body.trim() || action.body.length > 500)) return state
  switch (action.type) {
    case "approve":
      return state.pins.some((pin) => !pin.resolved)
        ? state
        : { ...state, decision: "approved", stale: false, feedback: "" }
    case "request":
      return { ...state, decision: "changes", feedback: action.body.trim(), stale: false }
    case "comment": {
      const { target, x, y, body } = action
      if (!state.layers.some((l) => l.id === target) || !Number.isFinite(x + y)) return state
      const pin = {
        id: state.pins.length + 1,
        x: clamp(x),
        y: clamp(y),
        target,
        notes: [{ body: body.trim() }],
        resolved: false,
      }
      return threaded(state, [...state.pins, pin])
    }
    case "toggle":
    case "reply": {
      const pin = state.pins.find((p) => p.id === action.id)
      if (!pin || (action.type === "reply" && pin.resolved)) return state
      const next =
        action.type === "toggle"
          ? { ...pin, resolved: !pin.resolved }
          : { ...pin, notes: [...pin.notes, { body: action.body.trim() }] }
      return threaded(
        state,
        state.pins.map((p) => (p === pin ? next : p)),
      )
    }
    default: {
      const layer = state.layers.find((l) => l.id === action.id)
      if (!layer) return state
      const next =
        action.type === "edit"
          ? { ...layer, fill: action.fill ?? layer.fill, radius: action.radius ?? layer.radius }
          : action.type === "restore"
            ? archived(state.frame, action.id)
            : original(state.frame, action.id)
      if (
        same(layer, next) ||
        !/^#[0-9a-f]{6}$/i.test(next.fill) ||
        !Number.isInteger(next.radius) ||
        next.radius < 0 ||
        next.radius > Math.min(32, next.height / 2)
      )
        return state
      return { ...pending(state), layers: state.layers.map((l) => (l === layer ? next : l)) }
    }
  }
}
