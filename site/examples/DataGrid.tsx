import { DataGrid, useLimoLocale, type LimoLocale, type TableColumn } from "@limo-ui/react"

const rows = [
  { id: "m", name: "Motion", issues: 7 },
  { id: "f", name: "Foundations", issues: 2 },
  { id: "d", name: "Documentation", issues: 4 },
] as const

type Copy = {
  label: string
  project: string
  openIssues: string
  empty: string
  projectNames: Record<(typeof rows)[number]["id"], string>
}

const messages = {
  en: {
    label: "Projects",
    project: "Project",
    openIssues: "Open issues",
    empty: "No rows",
    projectNames: { m: "Motion", f: "Foundations", d: "Documentation" },
  },
  "zh-CN": {
    label: "项目",
    project: "项目名称",
    openIssues: "待处理问题",
    empty: "暂无数据",
    projectNames: { m: "动效", f: "基础组件", d: "文档" },
  },
} satisfies Record<LimoLocale, Copy>

export default function DataGridExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const columns: TableColumn<(typeof rows)[number]>[] = [
    { id: "name", label: copy.project, value: (row) => copy.projectNames[row.id], sortable: true },
    { id: "issues", label: copy.openIssues, value: (row) => row.issues, sortable: true, width: 96 },
  ]
  return (
    <DataGrid
      label={copy.label}
      columns={columns}
      rows={rows}
      selectable
      resizable
      emptyMessage={copy.empty}
    />
  )
}
