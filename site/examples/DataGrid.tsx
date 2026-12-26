import { Button, DataGrid, Switch, useLimoLocale, type LimoLocale, type TableColumn } from "@limo-ui/react"
import { useRef, useState } from "react"
import { Columns3, X, BookOpen, Boxes, Orbit } from "lucide-react"

const en = {
  resize: "Resize columns",
  clear: "Clear selection",
  label: "Projects",
  project: "Project",
  issues: "Open issues",
  tasks: "Show tasks",
  selected: (n: number) => n + " selected",
  names: {
    m: "Motion",
    f: "Foundations",
    d: "Documentation",
    focus: "Focus",
    resize: "Resize",
    type: "Typography",
    guide: "Guide",
    api: "API",
  },
}
const messages = {
  en,
  "zh-CN": {
    resize: "调整列宽",
    clear: "清除选择",
    label: "项目",
    project: "项目名称",
    issues: "待办数",
    tasks: "显示任务",
    selected: (n: number) => "已选 " + n + " 项",
    names: {
      m: "动效",
      f: "基础组件",
      d: "文档",
      focus: "焦点",
      resize: "尺寸变化",
      type: "排版",
      guide: "指南",
      api: "接口",
    },
  },
} satisfies Record<LimoLocale, typeof en>

interface Project {
  id: keyof typeof en.names
  issues: number
  icon?: typeof Orbit
  tasks?: readonly Project[]
}
const rows: readonly Project[] = [
  {
    id: "m",
    icon: Orbit,
    issues: 7,
    tasks: [
      { id: "resize", issues: 4 },
      { id: "focus", issues: 3 },
    ],
  },
  { id: "f", icon: Boxes, issues: 2, tasks: [{ id: "type", issues: 2 }] },
  {
    id: "d",
    icon: BookOpen,
    issues: 4,
    tasks: [
      { id: "guide", issues: 3 },
      { id: "api", issues: 1 },
    ],
  },
]

export default function DataGridExample() {
  const { locale } = useLimoLocale()
  const t = messages[locale]
  const handle = useRef<HTMLButtonElement>(null)
  const [resize, setResize] = useState(false)
  const [tree, setTree] = useState(false)
  const [selection, setSelection] = useState<string[]>([])
  const columns: TableColumn<Project>[] = [
    {
      id: "name",
      label: t.project,
      value: (row) => t.names[row.id],
      sortable: true,
      filterable: true,
      width: 208,
      render: (row) =>
        row.icon ? (
          <strong
            style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 550, whiteSpace: "nowrap" }}
          >
            <row.icon className="project-icon" size={16} aria-hidden color="var(--limo-muted)" />
            {t.names[row.id]}
          </strong>
        ) : (
          t.names[row.id]
        ),
    },
    {
      id: "issues",
      label: t.issues,
      value: (row) => row.issues,
      sortable: true,
      filterable: true,
      width: 168,
      render: (row) => (
        <span style={{ display: "flex", alignItems: "center", gap: 8, fontVariantNumeric: "tabular-nums" }}>
          {row.issues}
          <span
            aria-hidden
            style={{ height: 5, width: "min(5rem,65%)", background: "var(--limo-hover)", borderRadius: 6 }}
          >
            <span
              style={{
                display: "block",
                height: "100%",
                width: (100 * row.issues) / 7 + "%",
                background: "var(--limo-accent)",
                borderRadius: 6,
              }}
            />
          </span>
        </span>
      ),
    },
  ]
  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        minWidth: 0,
        containerType: "inline-size",
        containerName: "projects",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Switch label={t.tasks} checked={tree} onCheckedChange={setTree} />
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <output style={{ fontSize: 13, color: "var(--limo-muted)" }}>
            {selection.length > 0 && t.selected(selection.length)}
          </output>
          {selection.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={t.clear}
              title={t.clear}
              onClick={() => {
                handle.current?.focus()
                setSelection([])
              }}
            >
              <X size={14} />
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            ref={handle}
            aria-label={t.resize}
            title={t.resize}
            aria-pressed={resize}
            onClick={() => setResize((value) => !value)}
          >
            <Columns3 size={16} />
          </Button>
        </div>
      </div>
      <DataGrid
        label={t.label}
        rows={rows}
        columns={columns}
        selectable
        resizable={resize}
        selectedIds={selection}
        onSelectionChange={setSelection}
        getChildren={tree ? (row) => row.tasks : undefined}
      />
    </div>
  )
}
