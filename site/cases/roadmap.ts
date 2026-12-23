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

export const roadmap: readonly { group: Group; items: readonly Proposal[] }[] = [
  {
    group: "engineering",
    items: [
      {
        name: "Multica",
        building: true,
        summary: "Assign an issue to an agent and follow the handoff through review.",
        summaryZh: "把问题分配给智能体，跟进任务交接与审查。",
        related: ["AssigneePicker", "AgentHandoffCard"],
      },
      {
        name: "Orca",
        building: true,
        summary: "Run parallel coding tasks and reconnect an interrupted session.",
        summaryZh: "并行运行编码任务，重新连接中断的会话。",
        related: ["BackgroundTaskQueue", "LogExplorer"],
      },
      {
        name: "OpenCode",
        summary: "Plan a terminal session and approve individual tool calls.",
        summaryZh: "规划终端会话，逐项审批工具调用。",
        related: ["AgentPlanEditor", "ToolApproval"],
      },
      {
        name: "Cursor",
        summary: "Select project context and accept individual code changes.",
        summaryZh: "选择项目上下文，逐条接受代码改动。",
        related: ["FileTree", "SuggestedEditReview"],
      },
      {
        name: "Sentry",
        summary: "Triage an exception and trace the events that preceded it.",
        summaryZh: "分诊异常，回溯出错前的事件。",
        related: ["ErrorSummary", "LogExplorer"],
      },
    ],
  },
  {
    group: "workflow",
    items: [
      {
        name: "Langfuse",
        building: true,
        summary: "Inspect a trace and score the response against a reference.",
        summaryZh: "检查调用链，对照参考答案为回复评分。",
        related: ["TraceFlameGraph", "EvaluationResults"],
      },
      {
        name: "n8n",
        summary: "Connect a webhook to a workflow and replay a failed step.",
        summaryZh: "将 Webhook 接入工作流，重试失败的步骤。",
        related: ["WorkflowSurface", "WebhookEditor"],
      },
      {
        name: "Dify",
        summary: "Test a prompt with variables and inspect the retrieved context.",
        summaryZh: "用变量测试提示词，核对检索到的上下文。",
        related: ["PromptVariables", "SourcePreview"],
      },
      {
        name: "OpenRouter",
        summary: "Compare model traffic and set a spending limit.",
        summaryZh: "比较模型流量，设置开支上限。",
        related: ["ModelTraffic", "UsageBudget"],
      },
    ],
  },
  {
    group: "data",
    items: [
      {
        name: "Supabase",
        summary: "Browse database rows and edit a nested JSON field.",
        summaryZh: "浏览数据库记录，编辑嵌套的 JSON 字段。",
        related: ["DataGrid", "JsonTreeEditor"],
      },
      {
        name: "PostHog",
        summary: "Compare two periods and track where customers drop out or return.",
        summaryZh: "对比两个时段，定位用户流失或回访的环节。",
        related: ["DateRangeComparison", "FunnelChart", "RetentionCohortTable"],
      },
      {
        name: "Airtable",
        summary: "Filter a table, edit records in bulk and save the view for later.",
        summaryZh: "筛选表格、批量编辑记录，保存视图供下次使用。",
        related: ["DataGrid", "FilterBuilder", "SavedViews"],
      },
      {
        name: "Notion",
        summary: "Organize a project brief and resolve comments in context.",
        summaryZh: "整理项目简报，在原文中处理评论。",
        related: ["RichTextEditor", "CommentThread"],
      },
      {
        name: "Slack",
        summary: "Catch up on channel activity and reply in a thread.",
        summaryZh: "查看频道动态，在讨论串中回复。",
        related: ["CollaborationStream", "MessageActions"],
      },
    ],
  },
  {
    group: "creation",
    items: [
      {
        name: "Figma",
        summary: "Inspect a layer and compare changes to its color.",
        summaryZh: "检查图层，对比颜色变化。",
        related: ["TreeView", "ColorPicker"],
      },
      {
        name: "Gamma",
        summary: "Turn an outline into slides and compare deck versions.",
        summaryZh: "将提纲生成幻灯片，比较不同版本。",
        related: ["ArtifactPanel", "ArtifactVersionHistory"],
      },
      {
        name: "ElevenLabs",
        summary: "Compare voice takes and trim a clip for export.",
        summaryZh: "试听不同录音，裁剪并导出片段。",
        related: ["WaveformPlayer", "AudioTrim"],
      },
      {
        name: "Granola",
        summary: "Review a meeting transcript and edit the action notes.",
        summaryZh: "核对会议转录，编辑待办事项。",
        related: ["LiveTranscript", "RichTextEditor"],
      },
      {
        name: "Calendly",
        summary: "Find a time across time zones, reschedule a meeting and review its history.",
        summaryZh: "跨时区查找空档，改约会议并查看变更记录。",
        related: ["MeetingScheduler", "EventCalendar", "ActivityTimeline"],
      },
      {
        name: "Raycast",
        summary: "Find an action and assign a shortcut for the next run.",
        summaryZh: "查找操作，为下次使用设置快捷键。",
        related: ["CommandPalette", "KeyboardShortcut"],
      },
    ],
  },
]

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
