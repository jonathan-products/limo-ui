import type { ComponentType } from "react"

import { projects } from "./projects"
export { projects }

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
    "./perplexity/{PerplexityCase,Report,Sources}.tsx",
    "./perplexity/desk.ts",
    "./perplexity/perplexity.css",
    "./v0/{V0Case,Conversation,Dashboard,Workspace}.tsx",
    "./v0/{model,builder}.ts",
    "./v0/{v0,dashboard}.css",
    "./codex/{CodexCase,Agent,Review}.tsx",
    "./codex/model.ts",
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
