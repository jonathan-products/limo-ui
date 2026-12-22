import type { ComponentType } from "react"
import { LinearCase } from "./linear"
import { StackAICase } from "./stack-ai"
import { ChatGPTCase } from "./chatgpt"

export const projects = [
  {
    id: "linear",
    name: "Linear",
    category: "Issue tracking",
    summary: "Filter the issue list, assign an owner and leave a comment in the activity log.",
    related: ["AppShell", "AssigneePicker"],
  },
  {
    id: "stack-ai",
    name: "Stack AI",
    category: "Workflow builder",
    summary: "Connect steps on a canvas and inspect the output of a test run.",
    related: ["WorkflowSurface", "RunTrace"],
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    category: "Conversation",
    summary: "Turn a prompt into a color palette, inspect the tools and copy the CSS.",
    related: ["AIChat", "ConversationHistory"],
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
  View: ComponentType
  files: readonly [SourceFile, ...SourceFile[]]
  components: readonly [string, ...string[]]
}
type SourceFile = { path: string; load: () => Promise<string> }

// Register reviewed imports explicitly. A work-in-progress folder must never create a route.
const sources = import.meta.glob<string>(
  [
    "./linear/{LinearCase,IssueList,IssueDetail,IssueFields}.tsx",
    "./linear/issues.ts",
    "./linear/linear.css",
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

const implementations: Partial<Record<Project["id"], Implementation>> = {
  linear: {
    View: LinearCase,
    files: files("linear", "LinearCase.tsx"),
    components: [
      "AppShell",
      "AssigneePicker",
      "ActivityTimeline",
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
    View: StackAICase,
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
    View: ChatGPTCase,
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

export const available = projects.flatMap((project) => {
  const implementation = implementations[project.id]
  return implementation ? [{ ...project, ...implementation, url: "#/cases/" + project.id }] : []
})
