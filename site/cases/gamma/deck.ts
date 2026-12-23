import type { RichTextRun } from "@limo-ui/react"
import type { Locale } from "../../i18n"

export type Local = string | Record<Locale, string>
export type Layout = "split" | "full" | "inset"
export type Palette = "dusk" | "tide" | "ember"
export type Card = {
  id: string
  title: Local
  body: Local | readonly RichTextRun[]
  notes: Local
  layout: Layout
  scene: number
  custom?: boolean
}
export type Deck = { cards: Card[]; active: string; palette: Palette }
export type Change =
  | "start"
  | "generate"
  | "edit"
  | "rewrite"
  | "theme"
  | "layout"
  | "move"
  | "duplicate"
  | "delete"
  | "restore"
  | "add"
export type Revision = { id: number; deck: Deck; action: Change }
export type State = Revision & { past: Revision[]; next: Revision[]; serial: number }

const t = (en: string, zh: string) => ({ en, "zh-CN": zh })
const sample = [
  [
    t("After dark", "星空入夜"),
    t(
      "A public night at the observatory. Five evenings of stargazing on the edge of the desert.",
      "天文台的公众开放夜。连续五晚，在沙漠边缘仰望星空。",
    ),
    t(
      "Open with the question: when did you last see the Milky Way?",
      "开场提问：你上次看到银河是什么时候？",
    ),
  ],
  [
    t("A sky worth seeing", "值得仰望的夜空"),
    t(
      "Our ridge sits beyond the city glow. After a short walk, visitors can trace the Milky Way without a telescope.",
      "山脊远离城市灯光。步行一小段路，游客就能用肉眼辨认银河。",
    ),
    t("Point out where the trail leaves the city lights behind.", "指出山路上看不到城市灯光的位置。"),
  ],
  [
    t("Follow the light", "循光而行"),
    t(
      "Meet at the west gate at 19:30. Follow the red lanterns to the dome for a guided look at Saturn.",
      "19:30 在西门集合。沿红色灯笼走向穹顶，在向导带领下观测土星。",
    ),
    t("Leave ten minutes for eyes to adjust to the dark.", "留十分钟让眼睛适应黑暗。"),
  ],
  [
    t("A quieter signal", "聆听星际信号"),
    t(
      "The radio array listens long after sunset. Turn a recorded pulse into a rhythm at our listening station.",
      "日落后，射电阵列仍在倾听。到声音体验站，把记录下来的脉冲转化为节奏。",
    ),
    t("Invite a volunteer to try the listening station.", "邀请一位观众体验声音站。"),
  ],
  [
    t("Save a night", "留一晚给星空"),
    t(
      "Join us from October 12 to 16. Each walk has room for 24 guests, with a step-free route to the terrace.",
      "10 月 12 日至 16 日期待你的到来。每场可接待 24 位访客，另设无台阶通道前往露台。",
    ),
    t("Close with the dates and the accessible route.", "结尾再次说明开放日期和无障碍路线。"),
  ],
]
const layouts: Layout[] = ["split", "full", "inset", "split", "full"]
const cards: Card[] = sample.map(([title, body, notes], scene) => ({
  id: "s" + scene,
  title,
  body,
  notes,
  scene,
  layout: layouts[scene],
}))
export const initial: State = {
  deck: { cards, palette: "dusk", active: "s0" },
  past: [],
  next: [],
  id: 1,
  serial: 1,
  action: "start",
}
export function value(text: Local, locale: Locale) {
  return typeof text === "string" ? text : text[locale]
}
export function runs(card: Card, locale: Locale): readonly RichTextRun[] {
  const { body } = card
  return typeof body === "string" || "en" in body ? [{ text: value(body, locale) }] : body
}
export const plain = (items: readonly RichTextRun[]) => items.map((r) => r.text).join("")
export const pick = (d: Deck) => d.cards.find((c) => c.id === d.active) ?? d.cards[0]
export function replace(d: Deck, patch: Partial<Omit<Card, "id">>): Deck {
  return { ...d, cards: d.cards.map((c) => (c.id === d.active ? { ...c, ...patch } : c)) }
}
export function reorder(d: Deck, ids: string[]) {
  const map = new Map(d.cards.map((c) => [c.id, c]))
  if (ids.length !== map.size || new Set(ids).size !== map.size || ids.some((id) => !map.has(id))) return d
  return { ...d, cards: ids.map((id) => map.get(id)!) }
}
export function insert(d: Deck, serial: number, blank: boolean): Deck {
  if (d.cards.length >= 12) return d
  const card = pick(d),
    index = d.cards.indexOf(card) + 1
  const id = "v" + serial
  const next: Card = blank
    ? {
        id,
        title: t("New card", "新卡片"),
        body: t("Add a thought here.", "在这里写下你的想法。"),
        scene: index % 5,
        notes: "",
        custom: card.custom,
        layout: "split",
      }
    : { ...card, id }
  return { ...d, active: id, cards: [...d.cards.slice(0, index), next, ...d.cards.slice(index)] }
}
export function remove(d: Deck) {
  if (d.cards.length === 1) return d
  const index = d.cards.indexOf(pick(d))
  const cards = d.cards.filter((c) => c.id !== d.active)
  return { ...d, cards, active: cards[Math.max(index - 1, 0)].id }
}
function snapshot({ id, deck, action }: State): Revision {
  return { id, deck, action }
}
export function apply(s: State, deck: Deck, action: Change): State {
  if (deck === s.deck) return s
  return {
    id: s.serial + 1,
    serial: s.serial + 1,
    deck,
    action,
    past: [snapshot(s), ...s.past].slice(0, 30),
    next: [],
  }
}
export function undo(s: State): State {
  return s.past.length ? { ...s, ...s.past[0], past: s.past.slice(1), next: [snapshot(s), ...s.next] } : s
}
export function redo(s: State): State {
  return s.next.length ? { ...s, ...s.next[0], past: [snapshot(s), ...s.past], next: s.next.slice(1) } : s
}
export const valid = (title: string, body: string) =>
  !!title.trim() &&
  !!body.trim() &&
  title.length <= 64 &&
  body.length <= 210 &&
  body.split(/\r\n?|\n/).length <= 6
export type Line = { title: string; body: string }
export function parse(source: string): Line[] | "empty" | "format" | "length" | "limit" {
  if (!source.trim()) return "empty"
  const text = source.replace(/\r\n?/g, "\n").trim()
  if (!/^#[ \t]+\S/.test(text)) return "format"
  const groups = text.split(/^#[ \t]+/m).slice(1)
  if (groups.length > 12) return "limit"
  const lines = groups.map((group) => {
    const [title, ...body] = group.split("\n")
    return { title: title.trim(), body: body.join(" ").replace(/\s+/g, " ").trim() }
  })
  if (lines.some((line) => !line.title || !line.body)) return "format"
  if (lines.some((line) => !valid(line.title, line.body))) return "length"
  return lines
}
export function build(lines: Line[], serial: number, palette: Palette): Deck {
  if (!lines.length || lines.length > 12 || lines.some((l) => !valid(l.title, l.body)))
    throw new RangeError("Invalid outline")
  const cards = lines.map((line, i) => {
    const match = sample.find(
      ([title, body]) =>
        (title.en === line.title && body.en === line.body) ||
        (title["zh-CN"] === line.title && body["zh-CN"] === line.body),
    )
    return {
      custom: !match,
      title: match?.[0] ?? line.title,
      body: match?.[1] ?? line.body,
      id: "g" + serial + "-" + i,
      notes: "",
      scene: i % 5,
      layout: layouts[i % 5],
    }
  })
  return { cards, palette, active: cards[0].id }
}
export function outline(d: Deck, l: Locale) {
  return d.cards
    .map((c) => "# " + value(c.title, l) + "\n" + plain(runs(c, l)).replace(/\s+/g, " "))
    .join("\n\n")
}
export const styles = ["concise", "points", "invite"] as const
export type Style = (typeof styles)[number]
export function rewrite(body: string, style: Style, locale: Locale) {
  const text = body.trim().replace(/\s+/g, " ")
  const sentences = text.split(/(?<=[.!?])\s+|(?<=[。！？])\s*/u).filter(Boolean)
  const first = sentences[0] ?? ""
  const zh = locale === "zh-CN"
  const prefix = zh ? "一起来看看：" : "Discover the story: "
  const result =
    style === "concise"
      ? first === text && text.length > 45
        ? text
            .slice(0, 42)
            .replace(/[\uD800-\uDBFF]$/, "")
            .trim() + "…"
        : first
      : style === "points"
        ? sentences
            .slice(0, 4)
            .map((s) => "• " + s)
            .join("\n")
        : prefix + text
  return result.length <= 210
    ? result
    : Array.from(result.slice(0, 208))
        .join("")
        .replace(/[\uD800-\uDBFF]$/, "") + "…"
}
export function changeList(a: Deck, b: Deck, l: Locale) {
  const changes: ("count" | "theme" | "layout" | "edit" | "move")[] = []
  if (a.palette !== b.palette) changes.push("theme")
  if (a.cards.length !== b.cards.length) changes.push("count")
  const shared = a.cards.filter((c) => b.cards.some((other) => other.id === c.id))
  if (shared.some((c, i) => b.cards.filter((bc) => shared.some((ac) => bc.id === ac.id))[i]?.id !== c.id))
    changes.push("move")
  const content = (c: Card) => [value(c.title, l), runs(c, l), value(c.notes, l), c.scene, !!c.custom]
  if (
    a.cards.some((card, i) => card.layout !== (b.cards.find((c) => c.id === card.id) ?? b.cards[i])?.layout)
  )
    changes.push("layout")
  if (
    a.cards.some((card, i) => {
      const other = b.cards.find((c) => c.id === card.id) ?? b.cards[i]
      return !other || JSON.stringify(content(card)) !== JSON.stringify(content(other))
    })
  )
    changes.push("edit")
  return changes
}
