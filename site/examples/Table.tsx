import { Table, useLimoLocale, type LimoLocale, type TableColumn } from "@limo-ui/react"

const rows = [
  { id: "l", name: "Lantern", status: "Draft", owner: "Ari" },
  { id: "r", name: "Riverside", status: "In review", owner: "Noor" },
  { id: "s", name: "Studio", status: "Published", owner: "Maya" },
] as const

type Copy = {
  label: string
  project: string
  status: string
  owner: string
  empty: string
  statuses: Record<(typeof rows)[number]["status"], string>
}

const messages = {
  en: {
    label: "Recent projects",
    project: "Project",
    status: "Status",
    owner: "Owner",
    empty: "No rows",
    statuses: { Draft: "Draft", "In review": "In review", Published: "Published" },
  },
  "zh-CN": {
    label: "最近项目",
    project: "项目名称",
    status: "状态",
    owner: "负责人",
    empty: "暂无数据",
    statuses: { Draft: "草稿", "In review": "审核中", Published: "已发布" },
  },
} satisfies Record<LimoLocale, Copy>

export default function TableExample() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const columns: TableColumn<(typeof rows)[number]>[] = [
    { id: "name", label: copy.project, value: (row) => row.name },
    { id: "status", label: copy.status, value: (row) => copy.statuses[row.status] },
    { id: "owner", label: copy.owner, value: (row) => row.owner },
  ]
  return <Table label={copy.label} columns={columns} rows={rows} emptyMessage={copy.empty} />
}
