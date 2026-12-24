import type { CaseLocale } from "./projects"
// Roadmap entries describe workflows only. They never supply a URL or a view.
export const groups = [
  { id: "creation", title: "Creation & productivity", short: "Creation", titleZh: "创作与效率" },
  { id: "data", title: "Data & collaboration", short: "Data & teams", titleZh: "数据与协作" },
  { id: "workflow", title: "AI workflows", short: "AI workflows", titleZh: "AI 工作流" },
  { id: "engineering", title: "Agents & engineering", short: "Engineering", titleZh: "智能体与工程" },
] as const

export type Group = (typeof groups)[number]["id"]

export type Proposal = {
  name: string
  summary: string
  summaryZh: string
  related: readonly [string, string, ...string[]]
  building?: boolean
}

export const roadmap: readonly { group: Group; items: readonly Proposal[] }[] = []

const en = {
  live: " live",
  upcoming: " upcoming",
  directory: "Case directory",
  search: "Search cases",
  clear: "Clear search",
  filter: "Filter by group",
  all: "All groups",
  roadmap: "Case roadmap",
  hint: "Upcoming examples. Links open the Limo UI components under consideration.",
  building: "In development",
  planned: "Planned",
  missing: "No matching cases",
  tryAgain: "Try a product, task or component name.",
  reset: "Reset filters",
}
export const directoryCopy = {
  en,
  "zh-CN": {
    live: " 个可体验",
    upcoming: " 个待推出",
    directory: "案例目录",
    search: "搜索案例",
    clear: "清空搜索",
    filter: "按类别筛选",
    all: "全部类别",
    roadmap: "案例路线图",
    hint: "以下案例尚未开放体验。点击组件名称，可查看拟用的 Limo UI 组件文档。",
    building: "开发中",
    planned: "已规划",
    missing: "没有匹配的案例",
    tryAgain: "试试产品、任务或组件名称。",
    reset: "重置筛选",
  },
} satisfies Record<CaseLocale, typeof en>
