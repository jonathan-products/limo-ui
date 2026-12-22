import type { ComponentType } from "react"

export const projects = [
  {
    id: "linear",
    name: "Linear",
    category: "Issue tracking",
    summary: "Triage a new issue, assign an owner and move it through the board.",
    related: ["KanbanBoard", "AssigneePicker"],
  },
  {
    id: "stack-ai",
    name: "Stack AI",
    category: "Workflow builder",
    summary: "Connect steps on a canvas and inspect the output of a test run.",
    related: ["WorkflowCanvas", "RunTrace"],
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    category: "Conversation",
    summary: "Start a conversation, refine a prompt and revisit earlier replies.",
    related: ["ChatComposer", "AIChat"],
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
type SourceFile = { path: string; text: string }

// Register reviewed imports explicitly. A work-in-progress folder must never create a route.
export const implementations: Partial<Record<Project["id"], Implementation>> = {}

export const available = projects.flatMap((project) => {
  const implementation = implementations[project.id]
  return implementation ? [{ ...project, ...implementation, url: "#/cases/" + project.id }] : []
})
