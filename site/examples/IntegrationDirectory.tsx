import {
  useLimoLocale,
  type LimoLocale,
  IntegrationDirectory,
  type IntegrationListing,
} from "@limo-ui/react"
import { useState } from "react"

const en = {
  calendarName: "Team calendar",
  calendarDesc: "Bring shared events into the workspace.",
  scheduling: "Scheduling",
  notebookName: "Studio notebook",
  notebookDesc: "Open project notes from a linked library.",
  knowledge: "Knowledge",
  gridName: "Issue tracker",
  gridDesc: "Sync the status of linked issues.",
  planning: "Planning",
  label: "Workspace integrations",
  selected: "Selected {name}",
  empty: "No matching integrations.",
}
const copy = {
  en,
  "zh-CN": {
    calendarName: "团队日历",
    calendarDesc: "将共享活动带入工作区。",
    scheduling: "日程安排",
    notebookName: "工作室笔记本",
    notebookDesc: "从关联库中打开项目笔记。",
    knowledge: "知识管理",
    gridName: "问题跟踪器",
    gridDesc: "同步关联问题的状态。",
    planning: "计划",
    label: "工作区集成",
    selected: "已选择 {name}",
    empty: "没有匹配的集成。",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

const integrations = (m: Record<keyof typeof en, string>): IntegrationListing[] => [
  {
    id: "calendar",
    name: m.calendarName,
    description: m.calendarDesc,
    category: en.scheduling,
    categoryLabel: m.scheduling,
    searchAliases: [
      en.calendarName,
      en.calendarDesc,
      en.scheduling,
      copy["zh-CN"].calendarName,
      copy["zh-CN"].calendarDesc,
      copy["zh-CN"].scheduling,
    ],
    status: "connected",
  },
  {
    id: "notebook",
    name: m.notebookName,
    description: m.notebookDesc,
    category: en.knowledge,
    categoryLabel: m.knowledge,
    searchAliases: [
      en.notebookName,
      en.notebookDesc,
      en.knowledge,
      copy["zh-CN"].notebookName,
      copy["zh-CN"].notebookDesc,
      copy["zh-CN"].knowledge,
    ],
  },
  {
    id: "grid",
    name: m.gridName,
    description: m.gridDesc,
    category: en.planning,
    categoryLabel: m.planning,
    searchAliases: [
      en.gridName,
      en.gridDesc,
      en.planning,
      copy["zh-CN"].gridName,
      copy["zh-CN"].gridDesc,
      copy["zh-CN"].planning,
    ],
    status: "unavailable",
  },
]

export default function IntegrationDirectoryExample() {
  const { locale } = useLimoLocale()
  const m = copy[locale]
  const listings = integrations(m)
  const [active, setActive] = useState<string>()
  return (
    <>
      <IntegrationDirectory
        label={m.label}
        emptyMessage={m.empty}
        integrations={listings}
        onOpen={setActive}
      />
      {active && (
        <div role="status">
          {m.selected.replace("{name}", listings.find((item) => item.id === active)?.name ?? "")}
        </div>
      )}
    </>
  )
}
