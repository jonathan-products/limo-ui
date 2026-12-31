# Limo UI roadmap

Start with the [design review](design-review.md). Soft is the visual baseline. The first six examples are where we test motion, keyboard interaction and adaptive layouts.

This inventory covers 278 components and product patterns, plus 8 decisions about the design system. The 278 checked items have working examples. They still need design approval and release review. Unchecked items are proposed work.

The interactive version lives under Roadmap in the playground. Update the catalog and roadmap data, then run `npm run roadmap` to refresh this document.

The [product case roadmap](README.md#product-cases) tracks complete workflows separately from this component inventory.

See the [component research](component-research.md) for the comparison with ten reference sites and the first implementation briefs.

## Current · Live prototypes (67)

### AI

- [x] AI Chat
- [x] AI Task
- [x] Context Meter
- [x] Chat Composer
- [x] AI Orb
- [x] Tool Approval
- [x] Permission Request
- [x] Run Trace
- [x] Approval Inbox
- [x] Agent Network
- [x] Confidence Gate
- [x] Source Map
- [x] Chat Message List

### Application

- [x] Multi-step Form
- [x] Team Access
- [x] File Dropzone
- [x] Stepper
- [x] Date Range Comparison
- [x] Overflow List
- [x] Power Search
- [x] Comment Pin
- [x] Navigation Stack

### Display

- [x] Image Comparison
- [x] Animated Text
- [x] Tabs
- [x] Avatar
- [x] Accordion
- [x] Badge
- [x] Empty State
- [x] Card
- [x] Separator
- [x] Sankey Chart
- [x] Tree View
- [x] File Tree

### Inputs

- [x] Calendar
- [x] Button
- [x] Switch
- [x] Select
- [x] Checkbox
- [x] Slider
- [x] Field
- [x] Input
- [x] Textarea
- [x] Toggle
- [x] Radio Group
- [x] One-time Code
- [x] Hold to Confirm
- [x] Wheel Picker
- [x] Date Range Picker
- [x] Segmented
- [x] Tree Select
- [x] Cascader
- [x] Mentions
- [x] Selectable Card Group

### Overlays

- [x] Command Palette
- [x] Dialog
- [x] Dropdown Menu
- [x] Drawer
- [x] Popover
- [x] Tooltip
- [x] Popconfirm

### Feedback

- [x] Toast
- [x] Progress
- [x] Alert
- [x] Skeleton
- [x] Spinner
- [x] Result

## Phase 1 · Foundations (76)

### Default design

- [ ] Semantic Color and Contrast
- [ ] Type and Icon Scale
- [ ] Spacing and Control Sizes
- [ ] Corners and Nested Radii
- [ ] Borders and Elevation
- [ ] Hover, Press and Focus States
- [ ] Motion and Reduced Motion
- [ ] Light and Dark Parity

### Layout and typography

- [x] Text
- [x] Heading
- [x] Link
- [x] Stack
- [x] Grid
- [x] Container
- [x] Scroll Area
- [x] Aspect Ratio

### Actions and navigation

- [x] Button Group
- [x] Split Button
- [x] Toggle Group
- [x] Toolbar
- [x] Breadcrumbs
- [x] Navigation Menu
- [x] Pagination
- [x] Skip Link
- [x] Slide to Confirm
- [x] Floating Table of Contents

### Form structure and validation

- [x] Form
- [x] Fieldset
- [x] Input Group
- [x] Checkbox Group
- [x] Repeating Fields
- [x] Error Summary

### Text and numeric inputs

- [x] Search Field
- [x] Password Field
- [x] Number Field
- [x] Currency Field
- [x] Phone Field
- [x] Tag Input
- [x] Range Slider
- [x] Duration Field

### Selection and scheduling

- [x] Listbox
- [x] Combobox
- [x] Autocomplete
- [x] Multi-select
- [x] Color Picker
- [x] Date Picker
- [x] Date Field
- [x] Color Field
- [x] Color Area
- [x] Date Time Field
- [x] Hue Slider
- [x] Alpha Slider
- [x] Transfer List
- [x] Time Picker
- [x] Time Zone Picker
- [x] Rating
- [x] Emoji Picker
- [x] Seat Map
- [x] Filter Chips

### Menus and disclosure

- [x] Alert Dialog
- [x] Context Menu
- [x] Menubar
- [x] Hover Card
- [x] Collapsible
- [x] Bottom Sheet

### Content and feedback

- [x] Avatar Group
- [x] Keyboard Shortcut
- [x] Inline Code
- [x] Copy Button
- [x] Status Indicator
- [x] Meter
- [x] Contrast Preview
- [x] Error State
- [x] Live Region
- [x] Numeric Ticker
- [x] QR Code

## Phase 2 · Applications (62)

### Workspace navigation

- [x] App Shell
- [x] Sidebar
- [x] Page Header
- [x] Workspace Switcher
- [x] Account Menu
- [x] Resizable Panels
- [x] Dockable Panel
- [x] Mobile Tab Bar

### Data browsing

- [x] Table
- [x] Data Grid
- [x] Virtual List
- [x] Description List
- [x] Filter Builder
- [x] Saved Views
- [x] Bulk Action Bar

### Reporting

- [x] Metric Card
- [x] Sparkline
- [x] Line Chart
- [x] Bar Chart
- [x] Donut Chart
- [x] Heatmap
- [x] Area Chart
- [x] Combined Chart
- [x] Radar Chart
- [x] Radial Chart
- [x] Funnel Chart
- [x] Scatter Chart
- [x] Waterfall Chart
- [x] Retention Cohort Table
- [x] Region Map

### Planning and collaboration

- [x] Kanban Board
- [x] Sortable List
- [x] Event Calendar
- [x] Activity Timeline
- [x] Comment Thread
- [x] Assignee Picker
- [x] Notification Center
- [x] Gantt Timeline
- [x] Meeting Scheduler
- [x] Live Presence

### Files and editing

- [x] File Browser
- [x] Upload Queue
- [x] File Preview
- [x] Inline Edit
- [x] Code Block
- [x] Diff Viewer
- [x] Log Explorer

### Accounts and permissions

- [x] Sign In
- [x] Sign Up
- [x] Password Recovery
- [x] Two-factor Setup
- [x] Profile Settings
- [x] Permission Matrix
- [x] Share Dialog

### Guidance and recovery

- [x] Onboarding Checklist
- [x] Product Tour
- [x] Unsaved Changes Prompt
- [x] Offline Banner
- [x] Session Timeout Warning
- [x] Undoable Action
- [x] Pull to Refresh
- [x] Swipe Actions

## Phase 3 · AI interfaces (49)

### Prompts and models

- [x] Model Picker
- [x] Prompt Suggestions
- [x] Prompt Library
- [x] Prompt Variables
- [x] Context Picker
- [x] Tool Selector

### Conversation

- [x] Border Beam
- [x] Conversation History
- [x] Message Actions
- [x] Message Branches
- [x] Streaming Markdown
- [x] Follow-up Questions
- [x] Response Feedback
- [x] Response Comparison
- [x] Collaboration Stream
- [x] Text Selection Actions

### Research and evidence

- [x] Inline Citation
- [x] Source List
- [x] Source Preview
- [x] Research Progress
- [x] Knowledge Base Browser
- [x] Document Indexing Status

### Agent execution

- [x] Agent Plan Editor
- [x] Tool Call Inspector
- [x] Clarification Request
- [x] Run Checkpoints
- [x] Agent Handoff
- [x] Background Task Queue
- [x] Agent Activity Indicator
- [x] Thinking Orb
- [x] Agent Change Ledger
- [x] Agent Steering

### Generated content

- [x] Artifact Panel
- [x] Artifact Version History
- [x] Suggested Edit Review
- [x] Structured Output Viewer
- [x] Generated Image Gallery
- [x] Generated Image Reveal
- [x] Pixel Reveal
- [x] Tidal Field

### Agent operations

- [x] Usage Budget
- [x] Cost Breakdown
- [x] Rate Limit Notice
- [x] Memory Manager
- [x] Evaluation Results
- [x] Context Breakdown
- [x] Agent Schedules
- [x] Trace Flame Graph
- [x] Model Traffic

## Phase 4 · Specialized (32)

### Specialized editors

- [x] Rich Text Editor
- [x] Code Editor
- [x] Workflow Canvas
- [x] Workflow Surface
- [x] JSON Tree Editor
- [x] Signature Pad

### Media and voice

- [x] Carousel
- [x] Image Cropper
- [x] Image Lightbox
- [x] Audio Recorder
- [x] Waveform Player
- [x] Voice Conversation
- [x] Live Transcript
- [x] Audio Trim
- [x] Chapter Scrubber
- [x] Media Player
- [x] Voice Activity Indicator
- [x] Voice Aura
- [x] Image Gallery Picker

### Commerce and subscriptions

- [x] Pricing Table
- [x] Plan Comparison
- [x] Checkout Summary
- [x] Payment Method Picker
- [x] Invoice History
- [x] Subscription Management
- [x] Order Tracking

### Integration settings

- [x] Integration Directory
- [x] Connected Accounts
- [x] API Key Manager
- [x] Webhook Editor
- [x] MCP Server Setup
- [x] Audit Log
