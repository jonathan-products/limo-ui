import { Table, type TableColumn } from "@limo-ui/react"

const rows = [
  { id: "l", name: "Lantern", status: "Draft", owner: "Ari" },
  { id: "r", name: "Riverside", status: "In review", owner: "Noor" },
  { id: "s", name: "Studio", status: "Published", owner: "Maya" },
]

const columns: TableColumn<(typeof rows)[number]>[] = [
  { id: "name", label: "Project", value: (row) => row.name },
  { id: "status", label: "Status", value: (row) => row.status },
  { id: "owner", label: "Owner", value: (row) => row.owner },
]

export default function TableExample() {
  return <Table label="Recent projects" columns={columns} rows={rows} />
}
