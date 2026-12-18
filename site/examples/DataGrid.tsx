import { DataGrid, type TableColumn } from "@limo-ui/react"

const rows = [
  { id: "m", name: "Motion", issues: 7 },
  { id: "f", name: "Foundations", issues: 2 },
  { id: "d", name: "Documentation", issues: 4 },
]

const columns: TableColumn<(typeof rows)[number]>[] = [
  { id: "name", label: "Project", value: (row) => row.name, sortable: true },
  { id: "issues", label: "Open issues", value: (row) => row.issues, sortable: true, width: 96 },
]

export default function DataGridExample() {
  return <DataGrid label="Projects" columns={columns} rows={rows} selectable resizable />
}
