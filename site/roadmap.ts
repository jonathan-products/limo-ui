import { catalog } from "./catalog"

export type RoadmapGroup = {
  phase: number
  group: string
  items: string[]
}

// A live example marks a prototype, not a stable release.
const liveGroups = [...new Set(catalog.map(({ category }) => category))]

export const roadmap: RoadmapGroup[] = [
  ...liveGroups.map((group) => ({
    phase: 0,
    group,
    items: catalog.filter(({ category }) => category === group).map(({ title }) => title),
  })),
  {
    phase: 1,
    group: "Default design",
    items: [
      "Semantic Color and Contrast",
      "Type and Icon Scale",
      "Spacing and Control Sizes",
      "Corners and Nested Radii",
      "Borders and Elevation",
      "Hover, Press and Focus States",
      "Motion and Reduced Motion",
      "Light and Dark Parity",
    ],
  },
  {
    phase: 1,
    group: "Layout and typography",
    items: ["Text", "Heading", "Link", "Stack", "Grid", "Container", "Scroll Area", "Aspect Ratio"],
  },
  {
    phase: 1,
    group: "Actions and navigation",
    items: [
      "Button Group",
      "Split Button",
      "Toggle Group",
      "Toolbar",
      "Breadcrumbs",
      "Navigation Menu",
      "Pagination",
      "Skip Link",
    ],
  },
  {
    phase: 1,
    group: "Form structure and validation",
    items: ["Form", "Fieldset", "Input Group", "Checkbox Group", "Repeating Fields", "Error Summary"],
  },
  {
    phase: 1,
    group: "Text and numeric inputs",
    items: [
      "Search Field",
      "Password Field",
      "Number Field",
      "Currency Field",
      "Phone Field",
      "One-time Code",
      "Tag Input",
      "Range Slider",
    ],
  },
  {
    phase: 1,
    group: "Selection and scheduling",
    items: [
      "Listbox",
      "Combobox",
      "Autocomplete",
      "Multi-select",
      "Color Picker",
      "Date Picker",
      "Date Range Picker",
      "Time Picker",
      "Time Zone Picker",
    ],
  },
  {
    phase: 1,
    group: "Menus and disclosure",
    items: ["Alert Dialog", "Context Menu", "Menubar", "Hover Card", "Collapsible", "Bottom Sheet"],
  },
  {
    phase: 1,
    group: "Content and feedback",
    items: [
      "Avatar Group",
      "Keyboard Shortcut",
      "Inline Code",
      "Copy Button",
      "Status Indicator",
      "Meter",
      "Empty State",
      "Error State",
      "Live Region",
    ],
  },
  {
    phase: 2,
    group: "Workspace navigation",
    items: [
      "App Shell",
      "Sidebar",
      "Page Header",
      "Workspace Switcher",
      "Account Menu",
      "Resizable Panels",
      "Mobile Tab Bar",
    ],
  },
  {
    phase: 2,
    group: "Data browsing",
    items: [
      "Table",
      "Data Grid",
      "Virtual List",
      "Tree View",
      "Description List",
      "Filter Builder",
      "Saved Views",
      "Bulk Action Bar",
    ],
  },
  {
    phase: 2,
    group: "Reporting",
    items: ["Metric Card", "Sparkline", "Line Chart", "Bar Chart", "Donut Chart", "Heatmap"],
  },
  {
    phase: 2,
    group: "Planning and collaboration",
    items: [
      "Kanban Board",
      "Sortable List",
      "Event Calendar",
      "Activity Timeline",
      "Comment Thread",
      "Assignee Picker",
      "Notification Center",
    ],
  },
  {
    phase: 2,
    group: "Files and editing",
    items: ["File Browser", "Upload Queue", "File Preview", "Inline Edit", "Code Block", "Diff Viewer"],
  },
  {
    phase: 2,
    group: "Accounts and permissions",
    items: [
      "Sign In",
      "Sign Up",
      "Password Recovery",
      "Two-factor Setup",
      "Profile Settings",
      "Permission Matrix",
      "Share Dialog",
    ],
  },
  {
    phase: 2,
    group: "Guidance and recovery",
    items: [
      "Onboarding Checklist",
      "Product Tour",
      "Unsaved Changes Prompt",
      "Offline Banner",
      "Session Timeout Warning",
      "Undoable Action",
    ],
  },
  {
    phase: 3,
    group: "Prompts and models",
    items: [
      "Model Picker",
      "Prompt Suggestions",
      "Prompt Library",
      "Prompt Variables",
      "Context Picker",
      "Tool Selector",
    ],
  },
  {
    phase: 3,
    group: "Conversation",
    items: [
      "Conversation History",
      "Message Actions",
      "Message Branches",
      "Streaming Markdown",
      "Follow-up Questions",
      "Response Feedback",
      "Response Comparison",
    ],
  },
  {
    phase: 3,
    group: "Research and evidence",
    items: [
      "Inline Citation",
      "Source List",
      "Source Preview",
      "Research Progress",
      "Knowledge Base Browser",
      "Document Indexing Status",
    ],
  },
  {
    phase: 3,
    group: "Agent execution",
    items: [
      "Agent Plan Editor",
      "Tool Call Inspector",
      "Tool Approval",
      "Clarification Request",
      "Run Checkpoints",
      "Agent Handoff",
      "Background Task Queue",
    ],
  },
  {
    phase: 3,
    group: "Generated content",
    items: [
      "Artifact Panel",
      "Artifact Version History",
      "Suggested Edit Review",
      "Structured Output Viewer",
      "Generated Image Gallery",
    ],
  },
  {
    phase: 3,
    group: "Agent operations",
    items: [
      "Run Trace",
      "Usage Budget",
      "Cost Breakdown",
      "Rate Limit Notice",
      "Memory Manager",
      "Evaluation Results",
    ],
  },
  {
    phase: 4,
    group: "Specialized editors",
    items: ["Rich Text Editor", "Code Editor", "Workflow Canvas", "JSON Tree Editor", "Signature Pad"],
  },
  {
    phase: 4,
    group: "Media and voice",
    items: [
      "Carousel",
      "Image Cropper",
      "Image Lightbox",
      "Audio Recorder",
      "Waveform Player",
      "Voice Conversation",
      "Live Transcript",
    ],
  },
  {
    phase: 4,
    group: "Commerce and subscriptions",
    items: [
      "Pricing Table",
      "Plan Comparison",
      "Checkout Summary",
      "Payment Method Picker",
      "Invoice History",
    ],
  },
  {
    phase: 4,
    group: "Integration settings",
    items: [
      "Integration Directory",
      "Connected Accounts",
      "API Key Manager",
      "Webhook Editor",
      "MCP Server Setup",
      "Audit Log",
    ],
  },
]
