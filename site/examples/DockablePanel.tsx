import {
  Button,
  Card,
  DockablePanel,
  Heading,
  Input,
  Text,
  useLimoLocale,
  type LimoLocale,
} from "@limo-ui/react"
import { useState, type CSSProperties } from "react"

const outputs = [
  "interview",
  "brief",
  "summary",
  "sources",
  "outline",
  "review",
  "next",
  "archived",
] as const
type Output = (typeof outputs)[number]
const en = {
  dock: "Dock panel to side",
  float: "Float panel",
  close: "Close panel",
  dockUnavailable: "Docking needs more workspace width",

  interview: "Interview notes",
  brief: "Project brief",
  summary: "Research summary",
  sources: "Source list",
  outline: "Working outline",
  review: "Review notes",
  next: "Next steps",
  archived: "Archived draft",
  project: "Project files",
  workspace: "Research workspace",
  open: "Open project files",
  plan: "Research plan",
  reviewFile: "Review this file alongside the project panel.",
  chooseFile: "Choose a file to review beside the workspace.",
  projectNote: "Project note",
  addNote: "Add a note",
  details: "Request details",
  requests: "Requests",
  access: "Review access request",
  design: "Design workspace access",
  requested: "Avery requested editor access to the project.",
  reviewNote: "Review note",
  leaveNote: "Leave a review note",
}
const messages = {
  en,
  "zh-CN": {
    dock: "将面板停靠至侧边",
    float: "浮动面板",
    close: "关闭面板",
    dockUnavailable: "工作区宽度不足，无法停靠",

    interview: "访谈笔记",
    brief: "项目简报",
    summary: "调研摘要",
    sources: "来源清单",
    outline: "工作大纲",
    review: "审阅记录",
    next: "下一步",
    archived: "归档草稿",
    project: "项目文件",
    workspace: "调研工作区",
    open: "打开项目文件",
    plan: "调研计划",
    reviewFile: "在项目面板旁审阅此文件。",
    chooseFile: "选择一个文件，在工作区旁审阅。",
    projectNote: "项目备注",
    addNote: "添加备注",
    details: "请求详情",
    requests: "请求",
    access: "审阅访问请求",
    design: "设计工作区访问权限",
    requested: "Avery 请求项目编辑权限。",
    reviewNote: "审阅备注",
    leaveNote: "留下审阅备注",
  },
} satisfies Record<LimoLocale, typeof en>

const workspaces = {
  minBlockSize: 300,
  border: "1px solid var(--limo-border)",
  borderRadius: "var(--limo-radius-lg)",
  background: "var(--limo-subtle)",
}

const wrapButton: CSSProperties = {
  minInlineSize: 0,
  maxInlineSize: "100%",
  blockSize: "auto",
  minBlockSize: "var(--limo-control-md)",
  paddingBlock: "var(--limo-space-2)",
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  textAlign: "start",
}

export default function Example() {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const [document, setDocument] = useState<Output | null>(null)

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", inlineSize: "100%" }}>
      <DockablePanel
        label={copy.project}
        labels={{
          dock: copy.dock,
          float: copy.float,
          close: copy.close,
          dockUnavailable: copy.dockUnavailable,
        }}
        panelWidth={232}
        dockBreakpoint={504}
        closeOnEscape
        style={workspaces}
        primary={({ open, openPanel }) => (
          <div style={{ display: "grid", gap: "var(--limo-space-3)", padding: "var(--limo-space-4)" }}>
            <Heading level={3}>{copy.workspace}</Heading>
            {!open && (
              <Button variant="secondary" style={wrapButton} onClick={openPanel}>
                {copy.open}
              </Button>
            )}
            <Card>
              <Text weight="semibold">{document ? copy[document] : copy.plan}</Text>
              <Text size="sm">{document ? copy.reviewFile : copy.chooseFile}</Text>
            </Card>
          </div>
        )}
      >
        <Input aria-label={copy.projectNote} placeholder={copy.addNote} />
        <ul style={{ display: "grid", gap: "var(--limo-space-2)", padding: 0, listStyle: "none" }}>
          {outputs.map((output) => (
            <li key={output}>
              <Button variant="ghost" style={wrapButton} onClick={() => setDocument(output)}>
                {copy[output]}
              </Button>
            </li>
          ))}
        </ul>
      </DockablePanel>
      <DockablePanel
        label={copy.details}
        labels={{
          dock: copy.dock,
          float: copy.float,
          close: copy.close,
          dockUnavailable: copy.dockUnavailable,
        }}
        panelWidth={232}
        dockBreakpoint={504}
        side="left"
        defaultOpen={false}
        defaultMode="docked"
        closeOnEscape
        style={workspaces}
        primary={({ openPanel }) => (
          <div style={{ display: "grid", gap: "var(--limo-space-3)", padding: "var(--limo-space-4)" }}>
            <Heading level={3}>{copy.requests}</Heading>
            <Card>
              <Button variant="ghost" style={wrapButton} onClick={openPanel}>
                {copy.access}
              </Button>
            </Card>
          </div>
        )}
      >
        <Text weight="semibold">{copy.design}</Text>
        <Text size="sm">{copy.requested}</Text>
        <Input aria-label={copy.reviewNote} placeholder={copy.leaveNote} />
      </DockablePanel>
    </div>
  )
}
