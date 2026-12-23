import type { ComponentType } from "react"

export const projects = [
  {
    id: "linear",
    name: "Linear",
    category: "Issue tracking",
    summary: "Triage issues, assign owners and follow the discussion.",
  },
  {
    id: "stack-ai",
    name: "Stack AI",
    category: "Workflow builder",
    summary: "Connect steps, run a workflow and trace the results.",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    category: "Conversation",
    summary: "Build a color palette in chat and copy the CSS.",
  },
] as const

export const priorities = [
  {
    name: "v0 / Lovable",
    summary: "Pair chat with a live preview so a team can compare and restore design revisions.",
    related: ["ChatComposer", "ArtifactPanel", "ArtifactVersionHistory"],
  },
  {
    name: "Perplexity",
    summary: "Extend the conversation into research so readers can check each claim against its source.",
    related: ["ResearchProgress", "InlineCitation", "SourceList"],
  },
  {
    name: "GitHub / Codex",
    summary: "Combine issue context and run history with file review and approval before applying edits.",
    related: ["FileTree", "DiffViewer", "ToolApproval"],
  },
] as const

export type Project = (typeof projects)[number]
export type Implementation = {
  loadView: () => Promise<ComponentType>
  files: readonly [SourceFile, ...SourceFile[]]
  components: readonly [string, ...string[]]
}
type SourceFile = { path: string; load: () => Promise<string> }

// Register reviewed imports explicitly. A work-in-progress folder must never create a route.
const sources = import.meta.glob<string>(
  [
    "./linear/{LinearCase,IssueList,IssueDetail,IssueFields}.tsx",
    "./linear/issues.ts",
    "./linear/{linear,relay-actions}.css",
    "./stack-ai/{StackAICase,Canvas,Inspector}.tsx",
    "./stack-ai/workflow.ts",
    "./stack-ai/stack-ai.css",
    "./chatgpt/{ChatGPTCase,Reply}.tsx",
    "./chatgpt/{workspace,palettes}.ts",
    "./chatgpt/chatgpt.css",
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
}

export const available = projects.map((project) => ({
  ...project,
  ...implementations[project.id],
  url: "#/cases/" + project.id,
}))
