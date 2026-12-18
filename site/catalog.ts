import type { ComponentType } from "react"

const views = import.meta.glob<{ default: ComponentType }>("./examples/*.tsx", { eager: true })
const examples = import.meta.glob<string>("./examples/*.tsx", {
  query: "?raw",
  import: "default",
  eager: true,
})

export const categories = ["All", "AI", "Application", "Inputs", "Display", "Feedback", "Overlays"] as const
export type Category = (typeof categories)[number]

function entry(id: string, title: string, category: Category, description: string, props: string) {
  const path = "./examples/" + id + ".tsx"
  return {
    id,
    title,
    category,
    description,
    props,
    View: views[path].default,
    code: examples[path],
    url: "#/components/" + id,
  }
}

export const originalCatalog = [
  entry(
    "AIChat",
    "AI Chat",
    "AI",
    "Build a conversation with a custom empty state, attachments, cancellation and retry. This local demo supports simple text transformations.",
    "messages, onSend, loading, onStop, error, onRetry, emptyState, actions",
  ),
  entry(
    "MultiStepForm",
    "Multi-step Form",
    "Application",
    "Keep field values across steps, validate input and receive the finished form as FormData.",
    "steps, current, defaultCurrent, onStepChange, onComplete, submitLabel",
  ),
  entry(
    "TeamAccess",
    "Team Access",
    "Application",
    "Invite teammates and edit their roles. Keep role permissions and persistence in your application.",
    "members, roles, onInvite, onRoleChange",
  ),
  entry(
    "AITask",
    "AI Task",
    "AI",
    "Inspect an agent’s progress one step at a time. Pause and resume this sample to run it to completion.",
    "title, steps, paused, onPause, onResume, onRetry",
  ),
  entry(
    "ImageCompare",
    "Image Comparison",
    "Display",
    "Drag the divider or use the arrow keys to compare two images in a shared frame.",
    "before, after, alt, defaultValue, value, onValueChange, monochromeBefore",
  ),
  entry(
    "AnimatedText",
    "Animated Text",
    "Display",
    "Reveal text word by word, highlight selected words, or roll between labels on hover and focus.",
    "text, effect, highlight, alternate",
  ),
  entry(
    "Calendar",
    "Calendar",
    "Inputs",
    "Choose a single day using a keyboard-accessible month grid.",
    "value, defaultValue, disabled, onValueChange, locale",
  ),
  entry(
    "ContextMeter",
    "Context Meter",
    "AI",
    "See how much of a model’s available context is used by each source.",
    "max, segments, label",
  ),
  entry(
    "FileDropzone",
    "File Dropzone",
    "Application",
    "Select local files by dropping or browsing. File type, size and count checks run before selection.",
    "accept, maxFiles, maxSize, value, onValueChange",
  ),
  entry(
    "Button",
    "Button",
    "Inputs",
    "Trigger actions with consistent loading, disabled and pressed states.",
    "variant, size, loading, iconOnly, disabled, onClick",
  ),
  entry(
    "Switch",
    "Switch",
    "Inputs",
    "Toggle a single preference and show its current state.",
    "label, checked, defaultChecked, onCheckedChange",
  ),
  entry(
    "CommandPalette",
    "Command Palette",
    "Overlays",
    "Find grouped commands by label, category or keyword, then select with Enter.",
    "items, trigger, open, onOpenChange, onSelect",
  ),
  entry(
    "ChatComposer",
    "Chat Composer",
    "AI",
    "Compose multiline messages. Enter sends and Shift + Enter inserts a new line.",
    "onSend, value, onValueChange, allowAttachments, accept, actions",
  ),
  entry(
    "Tabs",
    "Tabs",
    "Display",
    "Switch between related panels using arrow keys.",
    "items, defaultValue, onValueChange, keepMounted",
  ),
  entry(
    "Select",
    "Select",
    "Inputs",
    "Select a single option from a keyboard-navigable popup.",
    "options, placeholder, value, onValueChange, size",
  ),
  entry(
    "Dialog",
    "Dialog",
    "Overlays",
    "Focus on one action in a modal surface with automatic focus return.",
    "trigger, title, description, open, onOpenChange, footer",
  ),
  entry(
    "Stepper",
    "Stepper",
    "Application",
    "Display numbered milestones and return to a completed step. The current index starts at zero.",
    "steps, current, onStepChange",
  ),
  entry(
    "Toast",
    "Toast",
    "Feedback",
    "Queue brief notices from anywhere inside a ToastProvider.",
    "limit, timeout, closeLabel",
  ),
  entry(
    "Avatar",
    "Avatar",
    "Display",
    "Represent a person with a photo or a fallback when the image is unavailable.",
    "src, alt, fallback, size",
  ),
  entry(
    "Checkbox",
    "Checkbox",
    "Inputs",
    "Select independent items, including an indeterminate group state.",
    "label, checked, indeterminate, onCheckedChange",
  ),
  entry(
    "Slider",
    "Slider",
    "Inputs",
    "Adjust a numeric value by dragging or using the keyboard.",
    "min, max, step, label, value, onValueChange",
  ),
  entry(
    "DropdownMenu",
    "Dropdown Menu",
    "Overlays",
    "Choose actions with icons, shortcuts and disabled states.",
    "trigger, items, onSelect, align, side",
  ),
  entry(
    "Accordion",
    "Accordion",
    "Display",
    "Organize long content in expandable sections.",
    "items, multiple, value, onValueChange",
  ),
  entry(
    "Field",
    "Field",
    "Inputs",
    "Connect a label, hint and validation message to an input.",
    "label, description, error, children",
  ),
  entry(
    "Input",
    "Input",
    "Inputs",
    "Collect a line of text with native form semantics.",
    "size, name, type, required, onValueChange",
  ),
  entry(
    "Textarea",
    "Textarea",
    "Inputs",
    "Edit multiple lines of text inside a form.",
    "rows, value, name, maxLength, onValueChange",
  ),
  entry("Badge", "Badge", "Display", "Label a state with both text and color.", "tone, children"),
  entry(
    "Progress",
    "Progress",
    "Feedback",
    "Display measured progress or an indeterminate operation.",
    "label, value, max",
  ),
  entry(
    "Drawer",
    "Drawer",
    "Overlays",
    "Keep contextual settings within reach in an edge panel.",
    "side, trigger, title, description, open, onOpenChange",
  ),
  entry(
    "Alert",
    "Alert",
    "Feedback",
    "Place an inline message next to the action that needs attention.",
    "tone, title, children",
  ),
  entry(
    "AIOrb",
    "AI Orb",
    "AI",
    "Signal when an assistant is active with a scalable, decorative illustration.",
    "size, active",
  ),
  entry(
    "Toggle",
    "Toggle",
    "Inputs",
    "Change a pressed state while preserving an accessible button label.",
    "pressed, onPressedChange, size, defaultPressed",
  ),
  entry(
    "Popover",
    "Popover",
    "Overlays",
    "Show contextual controls next to a trigger.",
    "trigger, title, description, side, align",
  ),
  entry(
    "RadioGroup",
    "Radio Group",
    "Inputs",
    "Offer a visible set of mutually exclusive choices.",
    "options, value, defaultValue, onValueChange",
  ),
  entry(
    "Card",
    "Card",
    "Display",
    "Group related information and actions in a surface.",
    "children, className, style",
  ),
  entry(
    "Skeleton",
    "Skeleton",
    "Feedback",
    "Reserve space for content while it loads.",
    "style, className",
  ),
  entry(
    "Tooltip",
    "Tooltip",
    "Overlays",
    "Add a short explanation to a labeled control on hover or focus.",
    "trigger, content, side, align",
  ),
  entry(
    "Spinner",
    "Spinner",
    "Feedback",
    "Indicate an ongoing operation with an accessible status.",
    "size, aria-label",
  ),
  entry(
    "Separator",
    "Separator",
    "Display",
    "Divide related sections along either axis.",
    "orientation, className",
  ),
  entry(
    "OneTimeCode",
    "One-time Code",
    "Inputs",
    "Enter or paste a verification code through one native field with segmented feedback.",
    "length, name, value, defaultValue, onValueChange, onComplete, invalid, disabled",
  ),
  entry(
    "ToolApproval",
    "Tool Approval",
    "AI",
    "Review a tool’s scope and risk, submit one decision, and retry if the host can’t save it.",
    "request, onDecision, resolvedDecision, disabled",
  ),
  entry(
    "RunTrace",
    "Run Trace",
    "AI",
    "Inspect nested spans on a shared timeline, filter by name or status, and view the selected span’s details.",
    "title, spans, className",
  ),
  entry(
    "HoldToConfirm",
    "Hold to Confirm",
    "Inputs",
    "Require a deliberate hold before confirming an action, with a confirmation dialog for keyboard or assistive activation.",
    "onConfirm, confirmTitle, confirmDescription, confirmLabel, duration, disabled, size",
  ),
  entry(
    "WheelPicker",
    "Wheel Picker",
    "Inputs",
    "Choose a centered option by scrolling, swiping, or using the arrow keys. Disabled options are skipped.",
    "label, options, value, defaultValue, onValueChange, disabled",
  ),
  entry(
    "SankeyChart",
    "Sankey Chart",
    "Display",
    "Trace proportional flows through a layered graph. Inspect nodes, connected paths and exact values.",
    "title, nodes, links, formatValue, className",
  ),
]
type CatalogDefinition = Parameters<typeof entry>
const roadmapCatalog = import.meta.glob<CatalogDefinition[]>("./roadmap-catalog/*.json", {
  import: "default",
  eager: true,
})
export const catalog = [
  ...originalCatalog,
  ...Object.values(roadmapCatalog)
    .flat()
    .map((definition) => entry(...definition)),
]
export const catalogByTitle = new Map(catalog.map((item) => [item.title, item]))
export type Entry = (typeof catalog)[number]
