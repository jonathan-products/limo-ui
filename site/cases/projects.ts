import type { Locale } from "../i18n"
import type { Group } from "./roadmap"

export const projects = [
  {
    id: "linear",
    group: "data",
    name: "Linear",
    category: "Issue tracking",
    summary: "Triage issues, assign owners and follow the discussion.",
    categoryZh: "问题跟踪",
    summaryZh: "整理问题、分配负责人，跟进讨论进展。",
  },
  {
    id: "stack-ai",
    group: "workflow",
    name: "Stack AI",
    category: "Workflow builder",
    summary: "Connect steps, run a workflow and trace the results.",
    categoryZh: "工作流编排",
    summaryZh: "连接各个步骤，运行工作流并追踪执行结果。",
  },
  {
    id: "chatgpt",
    group: "creation",
    name: "ChatGPT",
    category: "Conversation",
    summary: "Build a color palette in chat and copy the CSS.",
    categoryZh: "对话助手",
    summaryZh: "在对话中生成配色方案，复制对应的 CSS。",
  },
  {
    id: "perplexity",
    group: "workflow",
    name: "Perplexity",
    category: "Research",
    summary: "Compare tools and trace each claim to a source.",
    categoryZh: "检索与研究",
    summaryZh: "比较不同工具，逐条核对结论的出处。",
  },
  {
    id: "v0",
    group: "creation",
    name: "v0",
    category: "UI builder",
    summary: "Describe a dashboard, edit design.json and restore a version.",
    categoryZh: "界面生成",
    summaryZh: "描述仪表盘，编辑 design.json，恢复历史版本。",
  },
  {
    id: "codex",
    group: "engineering",
    name: "Codex",
    category: "Code review",
    summary: "Review a patch, leave a note and approve or reject edits.",
    categoryZh: "代码审查",
    summaryZh: "审查补丁、添加评论，批准或拒绝改动。",
  },
  {
    id: "multica",
    group: "engineering",
    name: "Multica",
    category: "Agent collaboration",
    summary: "Assign tasks, hand work between agents and review the results.",
    categoryZh: "智能体协作",
    summaryZh: "分派团队任务，跨智能体交接并审阅交付成果。",
  },
  {
    id: "orca",
    group: "engineering",
    name: "Orca",
    category: "Parallel coding agents",
    summary: "Run tasks in separate worktrees, inspect diffs and resume after a disconnect.",
    categoryZh: "并行编程智能体",
    summaryZh: "在独立工作树中并行运行编程任务，检查代码差异，并在断线后恢复进度。",
  },
  {
    id: "langfuse",
    group: "workflow",
    name: "Langfuse",
    category: "Agent observability",
    summary: "Trace slow calls and model costs, compare runs and rate a response.",
    categoryZh: "智能体可观测性",
    summaryZh: "追踪慢调用与高成本模型，对比两次运行并评测回复。",
  },
  {
    id: "opencode",
    group: "engineering",
    name: "OpenCode",
    category: "Multi-model coding",
    summary: "Fork a session, compare model edits and resume after tool approval.",
    categoryZh: "多模型编程会话",
    summaryZh: "从历史会话分叉，对比模型改动，批准工具调用后继续执行。",
  },
  {
    id: "cursor",
    group: "engineering",
    name: "Cursor",
    category: "AI code editor",
    summary: "Pin code context, accept edits by change and test delivery dates.",
    categoryZh: "AI 代码编辑器",
    summaryZh: "固定代码上下文，逐段采纳修改，运行检查验证送达日期。",
  },
  {
    id: "n8n",
    group: "workflow",
    name: "n8n",
    category: "Workflow debugging",
    summary: "Trace a failed order, fix its mapping and retry without duplicates.",
    categoryZh: "工作流调试",
    summaryZh: "追踪失败订单，修正字段映射，重试并检查订单去重结果。",
  },
  {
    id: "dify",
    group: "workflow",
    name: "Dify",
    category: "Knowledge retrieval",
    categoryZh: "知识库检索",
    summary: "Index support documents, inspect matched chunks and compare the same query.",
    summaryZh: "为客服文档建立索引，核对召回分段，对比同一查询的结果。",
  },
  {
    id: "openrouter",
    group: "workflow",
    name: "OpenRouter",
    category: "Model routing",
    summary: "Compare model costs, test fallback routes and review billed usage.",
    categoryZh: "模型路由",
    summaryZh: "比较模型费用，测试备用路由并核对使用账单。",
  },
  {
    id: "supabase",
    group: "engineering",
    name: "Supabase",
    category: "Database studio",
    categoryZh: "数据库工作台",
    summary: "Edit rows, test a query and preview access by role.",
    summaryZh: "编辑记录、调试查询，并按角色预览行级访问权限。",
  },
] as const satisfies readonly {
  id: string
  group: Group
  name: string
  category: string
  categoryZh: string
  summaryZh: string
  summary: string
}[]

export type CaseLocale = Locale
const en = {
  title: "Featured cases",
  all: "View all cases",
  caption: "Local demos inspired by real products.",
  cases: "Cases",
  loading: "Loading cases…",
  failed: "Could not load the case directory.",
  reload: "Reload page",
}
export const featuredCopy = {
  en,
  "zh-CN": {
    title: "精选案例",
    all: "查看全部案例",
    caption: "取材于真实产品，所有操作均在本地模拟。",
    cases: "案例",
    loading: "正在加载案例…",
    failed: "无法加载案例目录。",
    reload: "重新加载",
  },
} satisfies Record<CaseLocale, typeof en>
