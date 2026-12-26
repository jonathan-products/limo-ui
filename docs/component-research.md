# Component coverage research

2026-12-18 · Baseline `4243dc4`. Compared public component pages, previews and plan descriptions from ten sites with Limo UI’s [package exports](../src/index.ts), [39 gallery prototypes](../site/catalog.ts) and [roadmap](roadmap.md). Some products publish different catalog counts across their pages, so this study uses component-level evidence where available.

**Gap** means no gallery prototype or equivalent public package component at the baseline. **Planned** means the gap already had a roadmap entry. **Partial** means a nearby Limo component exists and can be extended or composed. UI and motion in the first two tables describe the references. The implementation briefs specify original Limo behavior. Paid source, member-only demos, exact easing and durations were outside the evidence available for this review. A screenshot or catalog listing alone cannot establish how an animation runs.

## Source and access

| Source | Public evidence and what the paid tier adds | Limo overlaps and gaps |
| --- | --- | --- |
| HeroUI | The React catalog marks Free and Pro. Pro sells documented web and native components, full templates, themes and design tooling. [React catalog](https://heroui.com/en/docs/react/components) · [Pro catalog](https://heroui.pro/docs/react/components) · [Plans](https://heroui.pro/) | Already covered: common controls and overlays, command palette and basic chat. Planned: Data Grid, Sidebar, Kanban Board, Calendar events, rich text, charts and chat tools. New: File Tree as a file-specific composition of Tree View, Floating Table of Contents, Emoji Picker and several chart types. |
| Mobbin | Reference library of shipped screens. Public examples expose layout and categories. Pro includes full catalog access, flows and animations. [iOS](https://mobbin.com/discover/apps/ios/latest) · [Plans](https://mobbin.com/pricing) · [On activity menu](https://mobbin.com/explore/screens/ff0ebe8f-4a10-4871-a8fd-ba4286fbfe9d) · [Nu image selection](https://mobbin.com/explore/screens/ef57e268-fdee-469a-acfd-9dff3e04136d) | Bottom Sheet and Mobile Tab Bar are planned. Drawer and File Dropzone are partial equivalents for sheet navigation and media selection. New: Image Gallery Picker and Subscription Management. Mobile edge cases to carry into existing plans include scrolling inside a sheet and restoring focus after a modal selection. |
| Interactive Lab | Free educational simulators and step-through labs. The published navigation includes systems, algorithms and an architecture course. [Public home](https://interactivelab.io/) · [Systems](https://interactivelab.io/systems/) · [Algorithms](https://interactivelab.io/algorithms/) | Stepper and AI Task cover linear progress. Workflow Canvas was planned. A new Agent Network can use a node-and-connection view with pause, selection and a readable static equivalent. Course content and domain simulators sit outside the library’s scope. |
| Libraries.dev | Public playgrounds and MIT effect packages. Pro adds Studio parameter controls and exportable configurations. Commercial use of its on-device models has a separate plan requirement. [Catalog and FAQ](https://libraries.dev/) · [Studio](https://libraries.dev/studio) · [Pro](https://libraries.dev/pro) | AI Orb covers ambient AI status. Gaps include audio-responsive activity and image reveal. Treat metal, beam, gooey and distortion as optional treatments for demos. Keep ML inference and audio capture out of these display primitives. |
| beUI Pro | Paid source for web blocks, templates and native screens. Public component pages show variants, demos or documented behavior. [Catalog](https://pro.beui.dev/components) · [Plans and templates](https://pro.beui.dev/) | Multi-step Form, Context Meter and Chat Composer cover basic counterparts. Planned: Tool Approval, Agent Plan Editor, Run Trace, Evaluation Results, Background Task Queue, Diff Viewer. New: Approval Inbox, Date Range Comparison, Context Breakdown, Agent Schedules, Model Traffic, Retention Cohort Table and Log Explorer. |
| Bencho | Live interaction library. Standalone pages disclose sample behavior and identify individual Pro blocks. Pro unlocks source and its MCP library. [Catalog](https://bencho.dev/) · [About and free/Pro distinction](https://bencho.dev/about) · [Plans](https://bencho.dev/pricing) | Tabs, Slider, Image Comparison, Avatar and Accordion already cover several catalog families. Planned: Carousel, Date Range Picker, Resizable Panels, Audio Recorder, Sortable List and Password Field. New: Hold to Confirm, Slide to Confirm, Wheel Picker, Sankey Chart, Audio Trim, Chapter Scrubber and Pull to Refresh. |
| BoardUI | Free fundamentals and dashboards. Pro badges identify chart cards, agent modules and templates within the public catalog. [Simplified Chinese site](https://www.boardui.com/zh-hans) · [Catalog with tier badges](https://www.boardui.com/components) · [License](https://www.boardui.com/license) | AI Chat and Chat Composer cover the basics. Planned: Data Grid, Event Calendar, Metric Card, Heatmap and line/bar charts. New: Sankey, Radar, Radial, Scatter, Funnel, Area and Combined Chart, plus Meeting Scheduler and Region Map. |
| affectUI | Public previews and documentation with a free subset. Pro unlocks source for additional React components, screens, blocks, illustration and motion. [Catalog](https://www.affectui.com/components) · [Plans](https://www.affectui.com/pricing) | AI Task covers one linear run. Planned: Tool Approval, Agent Handoff, Run Checkpoints, Run Trace and Agent Plan Editor. New: Agent Network, Agent Activity Indicator, Agent Change Ledger, Agent Steering, Collaboration Stream, Trace Flame Graph and Live Presence. |
| Kobra | Navigation lists free items including the requested Input OTP. Pages for Trace Waterfall, Seat Map and Agent Map offer a Pro upgrade or individual purchase. [Free Input OTP and catalog](https://kobra.systems/components/input-otp) · [Pricing](https://kobra.systems/pricing) | Planned: One-time Code, Run Trace, Inline Citation, Signature Pad, Rich Text Editor and dialogs/sheets. New: Seat Map, Emoji Picker, Filter Chips, QR Code and Agent Network. Input Dissolve and Magnetic Dropzone are motion references for existing control families. |
| Watermelon UI | Free, open-source catalog of animated React components, blocks, dashboards and templates. [Catalog](https://ui.watermelon.sh/) · [Animated components and license](https://ui.watermelon.sh/animated-components) | Existing: Tooltip, Select, Dialog, Tabs and Switch. Planned: Sortable List, Carousel and Mobile Tab Bar. New: Media Player, Swipe Actions and Meeting Scheduler. Shared-layout disclosure is a reference for existing overlays and motion presets. |

## Paid references with reusable behavior

| Reference | Function | UI | Motion and evidence |
| --- | --- | --- | --- |
| HeroUI Pro Data Grid, File Tree, and floating contents | Sort, select and resize columns, browse or move files, jump to headings | Sticky headers, row selection and handles, indented branches, optional guide lines, active headings | File Tree documents animated expansion and a reduced-motion option. Data Grid docs record pinned headers, editing and virtualization; timing is unspecified. [Releases](https://heroui.pro/docs/react/releases/v1-0-0) · [File Tree](https://heroui.pro/docs/react/components/file-tree) · [Components](https://heroui.pro/docs/react/components) |
| beUI Pro Tool Approval and Approval Queue | Review tool, inputs and risk before approval. An inbox adds search, history and request changes | Request summary, action row, review dialog, note and supporting material | Public pages show pending and resolved states. Exact queue reflow and exit timing were unavailable. [Tool Approval](https://pro.beui.dev/components/tool-approval) · [Approval Queue](https://pro.beui.dev/components/approval-queue) |
| beUI Pro Background Agents and Agent Traces | Scan active jobs, respond to a blocker, replay nested steps and inspect duration and inputs | Status rows and progress rings, time ruler, offset span bars, selected span details | Background Agents describes progress fills and rolling step labels. Traces documents replay and shows elapsed time and spans. [Background Agents](https://pro.beui.dev/components/background-agents) · [Agent Traces](https://pro.beui.dev/components/agent-traces) |
| beUI Pro Date Range Compare and Eval Results | Compare date ranges with KPIs. Compare model or prompt versions and inspect failed cases | Presets, range grid, compare control, deltas, paired chart series or evaluation matrix | The date comparison describes rolling values, entering delta pills and redrawn sparklines. Eval Results supplies variant previews. [Date Range Compare](https://pro.beui.dev/components/date-range-compare) · [Eval Results](https://pro.beui.dev/components/eval-results) |
| affectUI agent patterns | See delegation, approvals, history and rollback impact | Tree or lanes for agents, cards showing scope, compact results, an undo ledger | Public descriptions specify hand-off movement along connectors and approval cards settling into a result row. Per-item purchase status varies. [Agent Crew](https://www.affectui.com/components/agent-crew) · [Approval Card](https://www.affectui.com/components/approval-card) · [Agent Ledger](https://www.affectui.com/components/agent-ledger) |
| Bencho Pro Hold to Delete, Option Wheel and Audio Trim | Confirm by holding, choose a discrete option, or trim an audio span | Progress in a pill, selected row centered in a curved drum, and draggable bounds around a waveform | Public pages describe rewind on release, tilt and blur around the selected row, and snapping to speech boundaries with a save wave. [Hold](https://bencho.dev/blocks/hold-delete) · [Wheel](https://bencho.dev/blocks/option-wheel) · [Audio Trim](https://bencho.dev/blocks/wave-trim) |
| Bencho Pro and BoardUI Pro Sankey | See how a quantity splits and trace connected flows | Scaled-width ribbons, categorical legend and detail on a node or branch | Bencho documents muting unrelated paths on hover. BoardUI publicly describes hover focus and period switching for its chart collection. [Bencho Sankey](https://bencho.dev/blocks/money-flow) · [BoardUI chart catalog](https://www.boardui.com/components) |
| Kobra Pro Trace Waterfall, Agent Map and Seat Map | Filter and inspect a run, follow agent transfers, or select seats | Search beside trace metrics, timed spans and inspector, route graph, venue map and selection summary | The paid pages show search, route and selection behaviors. Agent Map and Seat Map identify Motion as their animation layer. [Waterfall](https://kobra.systems/components/trace-waterfall) · [Agent Map](https://kobra.systems/components/agent-map) · [Seat Map](https://kobra.systems/components/seat-map) |
| Libraries.dev Studio Pro | Tune the visual response of an effect and export a configuration | Voice ring, loader canvas and parameter controls in Studio | The public ring describes audio/reactive directional light. Image FX transitions a processing placeholder into a generated image. [Studio](https://libraries.dev/studio) · [Voice Ring](https://libraries.dev/voice-ring) · [Image FX](https://libraries.dev/image) |
| Mobbin Pro flow evidence | Browse real mobile onboarding, purchase or settings journeys with recorded motion | Screens use native presentation, tabs, and contextual selection surfaces | Paid flow recordings cover transitions. This review could confirm static examples and the feature description. [Plans](https://mobbin.com/pricing) · [Activity menu example](https://mobbin.com/explore/screens/ff0ebe8f-4a10-4871-a8fd-ba4286fbfe9d) |

## Additional roadmap gaps

Each entry below is represented in the existing roadmap phases. The behavior is a Limo design target where source timing is unavailable.

| Family | New roadmap entries | Behavior to prototype |
| --- | --- | --- |
| Actions and navigation | Hold to Confirm, Slide to Confirm, Floating Table of Contents | Track deliberate input, reset on cancel and keep a keyboard path. Scroll position highlights the visible heading without moving focus. |
| Inputs and selection | Wheel Picker, Rating, Emoji Picker, Seat Map, Filter Chips | Selection follows keyboard and pointer. Reserved seats stay distinct from chosen seats. Selected filters can be removed in place. Keep focus visible when chips reflow. |
| Display | Numeric Ticker, QR Code | Value and fallback text are always readable. Animate only actual value changes. Keep codes sharp and static. |
| Charts | Sankey Chart, Area Chart, Combined Chart, Radar Chart, Radial Chart, Funnel Chart, Scatter Chart, Waterfall Chart, Region Map | Size marks from data, expose exact values and focusable details, cross-highlight related marks, and provide tabular or text equivalents. |
| Analytics | Retention Cohort Table, Date Range Comparison | Show cohort counts and relative periods together. Use the existing Calendar and planned Date Range Picker before composing a comparison with KPI cards. |
| Planning and collaboration | Gantt Timeline, Meeting Scheduler, Live Presence | Lay tasks or meetings on a time scale. Offer a keyboard equivalent for every drag. Preserve selection when live updates arrive. |
| Files and observability | File Tree, Log Explorer | Extend Tree View with file identity and selection. Filter live logs without losing the reader’s position. |
| Mobile gestures | Pull to Refresh, Swipe Actions | Show progress along the gesture, cancel below threshold, and provide visible refresh and row actions. |
| Conversation | Collaboration Stream, Text Selection Actions | Present author and recipient, hand-off and file content. Position actions near a selection and dismiss them on clear or Escape. |
| Agent execution | Approval Inbox, Agent Network, Agent Activity Indicator, Agent Change Ledger, Agent Steering | Build the inbox on Tool Approval. Pair network activity with text. Show ledger dependencies before undo. Let the host decide when steering takes effect. |
| Agent operations | Context Breakdown, Agent Schedules, Trace Flame Graph, Model Traffic | Show usage by source in a drill-down from Context Meter. Inspect live traffic or a call hierarchy without replaying unsolicited animation. |
| Media | Generated Image Reveal, Audio Trim, Chapter Scrubber, Media Player, Voice Activity Indicator, Image Gallery Picker | Preserve frame size across loading and results. Support keyboard time seeking and stable start/end handles. Treat audio level and thumbnails as host-provided data. |
| Commerce | Subscription Management, Order Tracking | Show plan state and confirmation before changing a subscription. Present dated tracking milestones with recovery and empty states. |

## First implementation briefs

Six separate change sets validate the library’s current patterns before the larger backlog. Follow [Soft and the design review checklist](design-review.md). Use public behaviors as references and make the visuals with Limo tokens, content and proportions. Test the package export, a real gallery example and all critical input paths. Prefer existing components, native semantics and CSS for transitions. Every demo is local and uses fictional data.

| Priority and roadmap item | Function and original UI | Motion and acceptance |
| --- | --- | --- |
| P0 · One-time Code | Single form input represented by segmented cells. Numeric entry, paste, one-time-code autofill hint, controlled and uncontrolled values, disabled and invalid states. Completion delegates verification to the caller. | Fade in the digit and emphasize the active segment. Preserve caret, selection and Backspace behavior. On invalid state show accessible feedback without shifting the layout or requiring animated cues. [Kobra free reference](https://kobra.systems/components/input-otp) |
| P0 · Tool Approval | Compact request card, named operation, risk and request details. Approve or reject via host callback, display pending and resolved states, and support retry after error. | Keep a stable header when the result replaces the footer. Use a short opacity transition. Test repeated activation, failure and keyboard operation. [beUI Pro reference](https://pro.beui.dev/components/tool-approval) |
| P0 · Run Trace | Inspect one run as an ordered set of spans in a split label and timeline view. Show nesting, relative start, duration, status, and selected details. | Focus or click spans to inspect. Use immediate keyboard selection, a short highlight transition and a readable narrow layout. Test zero-duration events, filters and empty data. [beUI Pro](https://pro.beui.dev/components/agent-traces) · [Kobra Pro](https://kobra.systems/components/trace-waterfall) |
| P1 · Hold to Confirm | Deliberate confirmation with progress inside a standard Limo action surface. Support pointer cancellation and an explicit confirmation path for keyboard and assistive technology. | Linear fill during hold, quick return on cancel, then confirmed status. Tests cover early release, one callback per completed hold, disabled and keyboard controls. [Bencho Pro reference](https://bencho.dev/blocks/hold-delete) |
| P1 · Wheel Picker | Discrete selection using a center band with stacked rows and step affordances. Support keyboard, wheel and touch. | Rows settle on a discrete choice with reduced motion support. Use legible neighboring rows and a stable label. Test disabled options and limits. [Bencho Pro reference](https://bencho.dev/blocks/option-wheel) |
| P1 · Sankey Chart | Layered flow data with width-scaled links, labels and exact-value summaries. Focus and pointer expose the same connected branches. | Fade unrelated ribbons on selection, with immediate highlighting in reduced motion. Test invalid data, empty input and keyboard selection. [Bencho Pro](https://bencho.dev/blocks/money-flow) · [BoardUI Pro](https://www.boardui.com/components) |

After these six, the next dependencies are Date Range Picker before Date Range Comparison, Tree View before File Tree, and Tool Approval plus Run Trace before Approval Inbox and Agent Network. Review larger domain patterns against real product use before promoting them to package primitives.

## Foundations follow-up

The roadmap's existing 253 component and pattern entries have prototypes after
PR #35. The eight remaining checklist entries track design-system decisions.
These three component gaps are ordered by what a user needs to author a valid
form value, then by interaction complexity. Use Soft and original examples.

1. **Date Field** · Direct keyboard or native touch entry of a calendar date.
   Accept a date-only value and support min, max, required and form reset.
   Keep the field in place while validity changes. The current Date Picker
   opens a separate calendar, which is useful when looking up a date.
   [HeroUI DateField](https://heroui.com/en/docs/react/components/date-field)
2. **Color Field** · Type or paste a hexadecimal color, preview the accepted
   color, show an accessible correction state for incomplete or invalid input,
   and submit the canonical value. Keep the preview and edit surface stable.
   [HeroUI ColorField](https://heroui.com/en/docs/react/components/color-field)
3. **Color Area** · Fine-tune saturation and brightness visually for a given
   hue. A single marker tracks the actual value. Pointer and touch follow the
   gesture immediately, with labeled keyboard controls for both channels and
   a visible high-contrast marker. Show the chosen color and exact channels.
   [HeroUI ColorArea](https://heroui.com/en/docs/react/components/color-area)

## Date, hue and transfer controls

The existing component entries have working examples. The remaining checklist
items track design-system decisions. Extend form input and exact color authoring
first, then add bulk membership editing as a larger interaction.

1. **Date Time Field** · Edit a local calendar date and time as one form value.
   Use the native control, keep bounds and reset feedback consistent, and
   preserve local wall time through submission. [MDN datetime-local](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/datetime-local)
2. **Hue Slider** · Adjust and read an exact hue with pointer, touch, and keyboard.
   Keep the rainbow track and slider thumb aligned with the same numeric value,
   preserve focus, and show the degrees in forced colors. Connect the example
   to Color Area through controlled state. [HeroUI ColorSlider](https://heroui.com/en/docs/react/components/color-slider) · [HeroUI Pro color tools](https://heroui.pro/docs/react/releases/v3-0-0)
3. **Transfer List** · Move selected options between available and included
   groups. Keep separate search and selection state in each group, show
   disabled and empty states, and keep a keyboard target after a move.
   Stack the groups at narrow widths. [Ant Design Transfer](https://ant.design/components/transfer/)

## Duration, opacity, and text contrast

The catalog provides a Time Picker for a local clock time. The next form
gap is an elapsed duration, followed by transparency control and checking a
text color pair. Use the Soft preset and original examples for all three.

1. **Duration Field** · Enter elapsed time as whole minutes, display the
   equivalent in hours and minutes, and submit the minute value. Keep the input
   and units in place as details change. Cover durations beyond 24 hours,
   empty and invalid values, bounds, native reset and forced colors.
   [Vitality Duration Input](https://www.vitalitydesignsystem.com/components/duration-input)
2. **Alpha Slider** · Adjust transparency from 0% to 100% independently of the
   base color. Use a checkerboard under a color ramp, retain the exact percent
   in forced colors, and keep direct keyboard and pointer response in both
   writing directions. Demonstrate the result on a sample surface.
   [React Aria Color Slider](https://react-aria.adobe.com/ColorSlider)
3. **Contrast Preview** · Compare an opaque text and background color. Keep a
   stable sample beside the ratio and separate AA results for normal and large
   text. Calculate against full precision and preserve the text result in
   forced colors. Use Color Field for editing in the example.
   [WCAG 2.2 Contrast (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Astryx interaction review

The first pass compared Limo at `3f3edb4` with 25 public contracts from the
[pinned Astryx specification tree](https://github.com/meta/astryx/tree/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components).
The [principles](https://astryx.atmeta.com/docs/principles) and
[token roles](https://astryx.atmeta.com/docs/tokens) informed the questions
below. The reference column describes documented behavior. Timing, imagery
and measurements in the examples are Limo's own. No upstream implementation,
artwork or visual baseline is part of the package.

The [full inventory by task](astryx-coverage.md) accounts for all 126
directories and distinguishes related APIs from verified interactions.
The first pass identified three open questions. The second pass below
tests them on an inbox, a photograph, a long transcript and a project grid.

Prioritize a task when the current example cannot demonstrate its outcome,
a control loses the user's place, or the behavior benefits several hosts.
Start with actions, selection and reflow. They meet all three conditions.

| User task and references | What the contract makes observable | Limo decision and proof |
| --- | --- | --- |
| Submit once · [Button][ax-button], ToggleButton | A busy action keeps its label's space and remains reachable. A toggle exposes a pressed value. | Offer `focusableWhileLoading` explicitly so existing disabled behavior remains compatible. Keep the same named action and suppress repeat input. A mark stays under Bold as focus moves to Italic. [Save and toggle tests](../e2e/control-states.spec.ts) |
| Understand a choice · Field, FieldStatus, TextInput, Switch, CheckboxInput, RadioList | Naming, validation, checked value and pending feedback are separate responsibilities. Form participation survives decoration. | Keep the host in charge of async work. Make the hint part of the hit area, preserve external description IDs and keep the input mounted. Check after a hint is added to an already checked control. [Hint tests](../tests/choice-description.test.tsx) |
| Choose a delivery plan · SelectableCard, [SelectableCardGroup][ax-cards] | A whole card selects a native radio or checkbox. A group gives the choices their shared name. | Add one controlled group API. Single selection moves one outline. Independent choices each have a check. Verify submitted values, disabled options, a rapid reversal and a locale change. [Card tests](../e2e/selectable-card-group.spec.ts) |
| Edit an image · [Toolbar][ax-toolbar], SegmentedControl, TabList | Movement inside a group depends on its role. A toolbar leaves activation to the user and protects editing keys. Edge alignment depends on surrounding padding. | Reuse direction handling across composites. Give Toolbar Home and End, preserve a caller veto and keep the photo unchanged until activation. Keep tabs and segments distinct from commands. [Keyboard tests](../e2e/toolbar-navigation.spec.ts) |
| Recover a hidden command · [OverflowList][ax-overflow], DropdownMenu | The reference measures the visible subset and lets a caller present the remainder. A menu has separate press, release and dismissal behavior. | Add a focused single-row action API with a built-in counted menu. Measure the actual labels, gaps and trigger. Retain action IDs through a resize. Test Escape before the first frame and while held. [Menu tests](../e2e/overflow-list.spec.ts) |
| Inspect a layout · Card, List, Banner, Resizable | Surface boundaries, padding and the resizing handle each have an owner. Persistent status belongs to a page or section. | Separate the canvas and raised surfaces even with shadows off. Expose the available width in the gallery with a native range. Keep the component mounted when resizing. Reuse existing panels and status components. [Width tests](../e2e/preview-width.spec.ts) |
| Compose or inspect data · ChatComposer, Table, Chart | The host owns the draft, stable row IDs and data scales. | See the editor and grid tasks below. Comparing series at a missing value remains open. |
| Build filters · [PowerSearch][ax-search], Tokenizer | A structured editor separates field, operator and value. | A row-oriented filter builder cannot demonstrate editing one condition in an inline query. Reuse the existing `FilterRule` data type. |
| Discuss a design · [CommentPin][ax-pin] | Closely spaced annotations keep participant identities and counts. | Reuse the thread model. Add a coordinate system, spatial groups and keyboard access to each member. |

### Second pass · finish and recover a task

Start each comparison with real work already in progress. Change the data
or layout during that work. Check the saved value, the active object, the
next available action and the visible position. A catalog screenshot only
shows that a route rendered. It cannot answer those four questions.

| Public contract | Limo design decision | Reproducible check |
| --- | --- | --- |
| [PowerSearch][ax-search] | Keep suggestions inside the search control. Committed predicates continue filtering until a replacement is complete. Use one active option and keep keyboard focus in the combobox. | [Find Sofia, edit a rule and cancel from a different control. Recover from an empty queue.](../e2e/power-search.spec.ts) |
| [CommentPin][ax-pin] | The host supplies physical fractions of the rendered image. Merge overlapping targets, keep draft keys separate and let the host reject a reply. | [Switch between two nearby authors, type two drafts, resolve one and reopen it. Resize across the grouping threshold.](../e2e/comment-pin.spec.ts) |
| [ChatComposerInput][ax-input] | Native editing remains the default. With attachments enabled and a positive threshold, paste stores exact text as a separate editable file. An application can handle the paste first. Send uses the existing message and files callback. | [Cancel an edit and send the saved file. Keep remove and send in view with a long name at 224 px.](../e2e/composer-clips.spec.ts) |
| [ChatMessageList][ax-list], [ChatVirtualizer][ax-window] | Standalone `ChatMessageList` measures rendered messages. `AIChat` opts in via `virtualized` and exposes `messageListRef`. Keep a stable message and offset across history loads. Provide full content for server rendering and when measurement is unavailable. | [Jump back to a brief, prepend a page, receive a reply, then return to the live edge.](../e2e/chat-message-list.spec.ts) [Delete the reading anchor.](../tests/chat-message-list.test.tsx) |
| [Table][ax-table] and its tree plugin | Keep sort and filter as separate controls. Project matching paths from host rows. Selecting visible rows leaves hidden IDs alone. The first column supports expansion and returning to a parent. | [Sort siblings, filter for a child, clear and resize.](../e2e/grid-hierarchy.spec.ts) [Collapse a focused child from outside the grid.](../tests/grid-hierarchy.test.tsx) |
| [ListInput][ax-order] | Use one keyed `RepeatingFields` list. Preview a reorder by grip, keys or step buttons. Commit through `onItemsChange`. | [Type a backup address, preview it at the top, cancel, then commit and check the actual input.](../e2e/repeating-order.spec.ts) |
| [NavigationStack][ax-stack] | A path visits screens lazily. Retain mounted drafts while the screen definition exists. Inactive screens skip native validation and submission. Back and Escape return to the invoking control. | [Save quiet hours, reverse navigation mid-flight and check RTL.](../e2e/navigation-stack.spec.ts) [Validate the outer form.](../tests/navigation-stack.test.tsx) |

The [review rows](design-review.md) and [motion rules](../MOTIONS.md)
own ongoing acceptance. The [remaining tasks](astryx-coverage.md) include
multi-day scheduling, link editing, grid windowing and touch navigation.
These checks exercise Limo independently. Ranking either library requires
a comparable task run on both products.

### Review images

These Chromium captures pair the same actions on `3f3edb4` and the revised
examples with reduced motion. Add one item, compare labeled preferences,
apply Bold and Tab to Italic, then apply Warm to the lake photo.

| Viewport | English | Simplified Chinese |
| --- | --- | --- |
| 1440 px, light | [Desktop controls](images/control-review/desktop-en.png) | [Desktop controls](images/control-review/desktop-zh-CN.png) |
| 390 px, dark, simulated touch | [Mobile controls](images/control-review/mobile-en.png) | [Mobile controls](images/control-review/mobile-zh-CN.png) |

In the new examples, [set a 224 px width](images/control-review/resize.png),
[find Archive in the menu](images/control-review/overflow.png) or
[choose instant delivery and both channels](images/control-review/cards.png).
The images record settled states. The linked tests above cover interruption
and focus recovery.

[ax-button]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/Button/Button.spec.md
[ax-cards]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/SelectableCardGroup/SelectableCardGroup.spec.md
[ax-toolbar]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/Toolbar/Toolbar.spec.md
[ax-overflow]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/OverflowList/OverflowList.spec.md
[ax-search]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/PowerSearch/PowerSearch.spec.md
[ax-pin]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/CommentPin/CommentPin.spec.md
[ax-input]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/Chat/ChatComposerInput.spec.md
[ax-list]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/Chat/ChatMessageList.spec.md
[ax-window]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/Chat/ChatVirtualizer.spec.md
[ax-table]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/Table/Table.spec.md
[ax-order]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/ListInput/ListInput.spec.md
[ax-stack]: https://github.com/meta/astryx/blob/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components/NavigationStack/NavigationStack.spec.md

### Second pass images

The earlier column records the starting examples before the new tasks
were available. The revised examples show the saved draft, child selection
and an in-progress reorder. The other four examples first appear in this
pass. The browser tests above check the transitions between these states.

| Task | Earlier example | Desktop · English | Mobile · Simplified Chinese |
| --- | --- | --- | --- |
| Draft with a long paste | [Composer](images/task-review/before-ChatComposer-en-1440.png) | [Attached note](images/task-review/ChatComposer-en-1440.png) | [Same prompt](images/task-review/ChatComposer-zh-CN-390.png) |
| Select a child and sort | [Grid](images/task-review/before-DataGrid-en-1440.png) | [Siblings in order](images/task-review/tree-en-1440.png) | [Selected task](images/task-review/tree-zh-CN-390.png) |
| Move a backup contact first | [Contacts](images/task-review/before-RepeatingFields-en-1440.png) | [Preview](images/task-review/order-en-1440.png) | [Move controls](images/task-review/order-zh-CN-390.png) |
| Add a condition | — | [Operator](images/task-review/search-active-en-1440.png) | [Work queue](images/task-review/search-active-zh-CN-390.png) |
| Reply to a clustered pin | — | [Photo](images/task-review/CommentPin-en-1440.png) | [Reply](images/task-review/CommentPin-zh-CN-390.png) |
| Receive a reply while reading | — | [Original brief](images/task-review/ChatMessageList-en-1440.png) | [Unread action](images/task-review/ChatMessageList-zh-CN-390.png) |
| Return from quiet hours | — | [Parent draft](images/task-review/NavigationStack-en-1440.png) | [Saved range](images/task-review/NavigationStack-zh-CN-390.png) |
