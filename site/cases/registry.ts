import type { ComponentType } from "react"
import type { Locale } from "../i18n"

export const projects = [
  {
    id: "linear",
    group: "engineering",
    name: "Linear",
    category: "Issue tracking",
    summary: "Triage issues, assign owners and follow the discussion.",
  },
  {
    id: "stack-ai",
    group: "engineering",
    name: "Stack AI",
    category: "Workflow builder",
    summary: "Connect steps, run a workflow and trace the results.",
  },
  {
    id: "chatgpt",
    group: "creation",
    name: "ChatGPT",
    category: "Conversation",
    summary: "Build a color palette in chat and copy the CSS.",
  },
  {
    id: "perplexity",
    group: "creation",
    name: "Perplexity",
    category: "Research",
    summary: "Compare tools and trace each claim to a source.",
  },
  {
    id: "v0",
    group: "creation",
    name: "v0",
    category: "UI builder",
    summary: "Describe a dashboard, edit design.json and restore a version.",
  },
  {
    id: "codex",
    group: "engineering",
    name: "Codex",
    category: "Code review",
    summary: "Review a patch, leave a note and approve or reject edits.",
  },
] as const

export const caseGroups = [
  { id: "creation", title: "Research & creation" },
  { id: "engineering", title: "Engineering & automation" },
] as const

export const priorities = [
  {
    name: "Airtable",
    summary: "Filter a table, edit records in bulk and save the view for later.",
    related: ["DataGrid", "FilterBuilder", "SavedViews"],
  },
  {
    name: "PostHog",
    summary: "Compare two periods and track where customers drop out or return.",
    related: ["DateRangeComparison", "FunnelChart", "RetentionCohortTable"],
  },
  {
    name: "Calendly",
    summary: "Find a time across time zones, reschedule a meeting and review its history.",
    related: ["MeetingScheduler", "EventCalendar", "ActivityTimeline"],
  },
] as const

export type Project = (typeof projects)[number]
export type Implementation = {
  loadView: () => Promise<ComponentType<{ locale?: Locale }>>
  files: readonly [SourceFile, ...SourceFile[]]
  components: readonly [string, ...string[]]
}
type SourceFile = { path: string; load: () => Promise<string> }

// Register reviewed imports explicitly. A work-in-progress folder must never create a route.
const sources = import.meta.glob<string>(
  [
    "./linear/{LinearCase,IssueList,IssueDetail,IssueFields}.tsx",
    "./linear/issues.ts",
    "./linear/locale.tsx",
    "./linear/{linear,relay-actions}.css",
    "./stack-ai/{StackAICase,Canvas,Inspector}.tsx",
    "./stack-ai/workflow.ts",
    "./stack-ai/locale.tsx",
    "./stack-ai/stack-ai.css",
    "./chatgpt/{ChatGPTCase,Reply}.tsx",
    "./chatgpt/{workspace,palettes,copy}.ts",
    "./chatgpt/chatgpt.css",
    "./perplexity/{PerplexityCase,Report,Sources}.tsx",
    "./perplexity/{desk,locale}.ts",
    "./perplexity/perplexity.css",
    "./v0/{V0Case,Conversation,Dashboard,Workspace}.tsx",
    "./v0/{model,builder,locale}.ts",
    "./v0/{v0,dashboard}.css",
    "./codex/{CodexCase,Agent,Review}.tsx",
    "./codex/{model,copy}.ts",
    "./codex/{codex,review}.css",
  ],
  { query: "?raw", import: "default" },
)

function files(id: Project["id"], entry: string): Implementation["files"] {
  const root = "./" + id + "/"
  const others = Object.keys(sources).filter((key) => key.startsWith(root) && key !== root + entry)
  return [
    { path: entry, load: sources[root + entry] },
    ...others.map((key) => ({
      path: key.slice(root.length),
      load: sources[key],
    })),
  ]
}

const implementations: Record<Project["id"], Implementation> = {
  linear: {
    loadView: async () => (await import("./linear/LinearCase")).LinearCase,
    files: files("linear", "LinearCase.tsx"),
    components: [
      "AppShell",
      "AssigneePicker",
      "ActivityTimeline",
      "CommandPalette",
      "Checkbox",
      "SearchField",
      "Select",
      "Popover",
      "EmptyState",
      "Avatar",
      "Button",
      "Dialog",
      "Field",
      "Input",
      "Textarea",
    ],
  },
  "stack-ai": {
    loadView: async () => (await import("./stack-ai/StackAICase")).StackAICase,
    files: files("stack-ai", "StackAICase.tsx"),
    components: [
      "WorkflowSurface",
      "RunTrace",
      "Segmented",
      "DropdownMenu",
      "Popover",
      "Button",
      "Field",
      "Input",
      "Textarea",
      "Switch",
    ],
  },
  chatgpt: {
    loadView: async () => (await import("./chatgpt/ChatGPTCase")).ChatGPTCase,
    files: files("chatgpt", "ChatGPTCase.tsx"),
    components: [
      "AIChat",
      "ConversationHistory",
      "AITask",
      "ToolCallInspector",
      "InlineCitation",
      "ResponseFeedback",
      "CodeBlock",
      "CopyButton",
      "Drawer",
      "DropdownMenu",
      "Button",
      "Dialog",
    ],
  },
  perplexity: {
    loadView: async () => (await import("./perplexity/PerplexityCase")).PerplexityCase,
    files: files("perplexity", "PerplexityCase.tsx"),
    components: [
      "InlineCitation",
      "SourceList",
      "ResearchProgress",
      "Segmented",
      "Button",
      "Drawer",
      "Input",
      "Select",
      "Textarea",
    ],
  },
  v0: {
    loadView: async () => (await import("./v0/V0Case")).V0Case,
    files: files("v0", "V0Case.tsx"),
    components: [
      "ChatComposer",
      "ArtifactPanel",
      "ArtifactVersionHistory",
      "FileTree",
      "Segmented",
      "Button",
      "Popover",
      "Dialog",
      "Field",
      "Textarea",
    ],
  },
  codex: {
    loadView: async () => (await import("./codex/CodexCase")).CodexCase,
    files: files("codex", "CodexCase.tsx"),
    components: [
      "DiffViewer",
      "ToolApproval",
      "FileTree",
      "RunTrace",
      "Button",
      "Dialog",
      "Drawer",
      "SearchField",
      "Segmented",
      "Textarea",
    ],
  },
}

export const available = projects.map((project) => ({
  ...project,
  ...implementations[project.id],
  url: "#/cases/" + project.id,
}))
