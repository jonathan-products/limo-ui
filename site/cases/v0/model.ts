export type Design = {
  title: string
  accent: "blue" | "violet" | "teal" | "orange"
  chart: "line" | "bars"
  orders: boolean
  compact: boolean
  days: 7 | 14 | 30
}

export type Revision = { id: string; prompt: string; design: Design; summary: string; base: string }

const starter: Design = {
  title: "Store overview",
  accent: "blue",
  chart: "line",
  orders: false,
  compact: false,
  days: 14,
}

export const seed: Revision[] = [
  {
    id: "v1",
    base: "",
    prompt: "Build a sales dashboard for Northstar, my online store. Show me the last 14 days.",
    summary: "I built a two-week overview with a line chart you can explore by day.",
    design: starter,
  },
  {
    id: "v2",
    base: "v1",
    prompt: "Show the last 30 days and add recent orders below the chart.",
    summary: "I expanded the chart to 30 days and added a recent orders table.",
    design: { ...starter, days: 30, orders: true },
  },
]

function describe(design: Design) {
  return {
    Title: design.title,
    Accent: design.accent[0].toUpperCase() + design.accent.slice(1),
    Chart: design.chart === "bars" ? "Bars" : "Line",
    "Recent orders": design.orders ? "Shown" : "Hidden",
    Density: design.compact ? "Compact" : "Spacious",
    "Date range": design.days + " days",
  }
}

export function changes(before: Design, after: Design) {
  const old = describe(before)
  const next = describe(after)
  return (Object.keys(old) as (keyof typeof old)[])
    .filter((key) => old[key] !== next[key])
    .map((label) => ({ label, before: old[label], after: next[label] }))
}

// Only the last explicit choice for each property is applied ("from blue to violet").
function accentOf(color: string): Design["accent"] {
  if (/violet|purple|紫/.test(color)) return "violet"
  if (/teal|青/.test(color)) return "teal"
  if (/orange|橙/.test(color)) return "orange"
  return "blue"
}

function parse(text: string): Partial<Design> | string {
  const range = text.match(/\d+[ -]*(?:days?\b|d\b|天)/g)?.at(-1)
  const days = range && parseInt(range, 10)
  if (days !== undefined && days !== 7 && days !== 14 && days !== 30) {
    return "Choose a date range of 7, 14 or 30 days."
  }
  const color = text.match(/\b(?:blue|violet|purple|teal|orange)\b|蓝|紫|青|橙/g)?.at(-1)
  const chart = text.match(/\b(?:bars?|line)\b|柱状|柱形|条形|折线|曲线/g)?.at(-1)
  const density = text.match(/\b(?:compact|dense|spacious|roomy)\b|紧凑|宽松|宽敞/g)?.at(-1)
  const orders = text
    .match(
      /\b(?:hide|remove|without|no|add|include|show|with) (?:the |an? )?(?:recent )?orders\b|\ba recent orders table\b|(?:隐藏|移除|去掉|显示|添加|增加|加入|加上)(?:最近|近期)?的?订单/g,
    )
    ?.at(-1)
  return {
    ...(days && { days }),
    ...(color && { accent: accentOf(color) }),
    ...(chart && { chart: /line|线/.test(chart) ? "line" : "bars" }),
    ...(density && { compact: /compact|dense|紧凑/.test(density) }),
    ...(orders && { orders: !/hide|remove|without|no |隐藏|移除|去掉/.test(orders) }),
  }
}

export function generate(base: Revision, prompt: string, id: string): Revision | string {
  if (prompt.length > 1000) return "Try a shorter request of up to 1,000 characters."
  if (/[<>]/.test(prompt)) return "Use plain text to describe your edits."
  // Remove the title before interpreting other keywords, even for combined requests.
  const quoted = prompt.match(/"([^"]*)"|“([^”]*)”|「([^」]*)」|'([^']*)'/)
  const name = quoted
    ?.slice(1)
    .find((value) => value !== undefined)
    ?.trim()
  const text = (quoted ? prompt.replace(quoted[0], "") : prompt).toLowerCase().trim()
  const rename = /\b(?:rename|title|called|named|call it|name it)\b|命名|标题|改名/.test(text)
  if (rename && (!name || name.length > 60 || /[\r\n]/.test(name))) {
    return 'Use a quoted title of 1–60 characters, like Rename to "North coast".'
  }
  const fresh =
    /\b(?:create|build|new|generate)\b.*\bdashboard\b|(?:新建|创建|生成).*(?:仪表板|看板|仪表盘)/.test(text)
  const patch = parse(text)
  if (typeof patch === "string") return patch
  if (!fresh && !rename && !Object.keys(patch).length) {
    return "Try “Use violet bars”, “Hide recent orders” or “Show the last 7 days”."
  }
  const design = { ...(fresh ? starter : base.design), ...patch, ...(rename && name && { title: name }) }
  const delta = changes(base.design, design)
  if (!delta.length) {
    return "This version already has those settings. Try a different chart or date range."
  }
  const summary = delta.map(({ label, after }) => label + " → " + after).join(" · ")
  return { id, base: base.id, prompt, summary, design }
}

export function restore(from: Revision, id: string): Revision {
  return {
    id,
    base: from.id,
    design: { ...from.design },
    prompt: "Restore " + from.id,
    summary: "I restored the design from " + from.id + " and kept the later versions in history.",
  }
}

export function parseDesign(text: string): Design | string {
  if (text.length > 2048) return "Keep the design under 2,048 characters."
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return "Check your JSON syntax, including quotes and commas."
  }
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data) ||
    Object.keys(data).some((key) => !Object.hasOwn(starter, key))
  )
    return "Only the six design fields are supported."
  const { title, accent, chart, days, compact, orders } = data as Partial<Design>
  if (typeof title !== "string" || !title.trim() || title.length > 60 || /[<>\r\n]/.test(title))
    return "Use a plain title of 1–60 characters."
  if (accent !== "blue" && accent !== "violet" && accent !== "orange" && accent !== "teal")
    return "Choose blue, violet, orange or teal."
  if (chart !== "bars" && chart !== "line") return "Choose bars or line."
  if (days !== 7 && days !== 14 && days !== 30) return "Use 7, 14 or 30 days."
  if (typeof compact !== "boolean" || typeof orders !== "boolean")
    return "Set orders and compact to true or false."
  return { title: title.trim(), accent, chart, days, compact, orders }
}
