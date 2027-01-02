# Astryx and Limo UI by user task

The [pinned Astryx tree](https://github.com/meta/astryx/tree/8aef579911e7cc19529ecc8e814404a83f03d765/docs/specs/components)
contains 126 top-level directories. Its 259 non-Swift specifications include
plugins, internal parts and system rules. For example, 22 files describe the
table family alone. Each directory appears once in the first column.
The middle column lists [Limo exports](../src/index.ts) with related
[gallery examples](../site/examples) or supporting infrastructure.
This inventory records scope. Visual quality and task completion require
separate browser evidence.

**Changed** identifies a task covered by a new regression test. **Existing**
identifies a local example to exercise. **Partial** identifies a narrower or
adjacent capability. **Gap** means the described task still needs a public
solution. **Compose** identifies a behavior that can stay with the host or an
existing component. See the [design review](design-review.md) for acceptance
criteria and [research notes](component-research.md#astryx-interaction-review)
for the design decisions.

## Find work, edit it and return to it

| Astryx directories | Limo starting point | Decision and boundary |
| --- | --- | --- |
| `PowerSearch` | `PowerSearch`, `FilterBuilder` | **Changed** · [Edit a condition and cancel](../e2e/power-search.spec.ts) without deleting other predicates. The editor stays in the search surface. |
| `CommentPin` | `CommentPin`, `CommentThread` | **Changed** · [Switch between overlapping discussions](../e2e/comment-pin.spec.ts). Keep each unsent reply with its thread. The host supplies image coordinates. |
| `Chat` | `ChatComposer`, `ChatMessageList`, `AIChat` | **Changed** · [Edit a long paste](../e2e/composer-clips.spec.ts) independently of the prompt. [Queue follow-ups while a reply is running](../e2e/composer-queue.spec.ts), then steer, edit or remove them. [Read older messages](../e2e/chat-message-list.spec.ts) as a new reply arrives. Dictation and rich inline tokens remain separate work. |
| `Table` | `Table`, `DataGrid`, `VirtualList` | **Changed** · [Filter children, sort siblings and select visible rows](../e2e/grid-hierarchy.spec.ts). Windowing and pinned columns remain gaps in the grid. |
| `ListInput` | `RepeatingFields` | **Changed** · [Change contact priority](../e2e/repeating-order.spec.ts) with a grip or keyboard. Check focus, values and cancellation by record ID. |
| `NavigationStack` | `NavigationStack` | **Changed** · [Save a nested setting and go back](../e2e/navigation-stack.spec.ts). Retain the parent draft and restore the opener. Edge swipe remains open. |
| `OverflowList` | `OverflowList` | **Changed** · [Shrink an action row](../e2e/overflow-list.spec.ts) while a command has focus. The component owns the overflow menu for commands. |
| `SelectableCard`, `SelectableCardGroup` | `SelectableCardGroup` | **Changed** · [Choose a delivery option and independent channels](../e2e/selectable-card-group.spec.ts). The group supplies the radio or checkbox semantics. |
| `ClickableCard` | `Card`, `Link` | **Partial** · An explicit link works inside a card. A whole-card action must also preserve nested controls and text selection. |
| `CommandPalette`, `Kbd` | `CommandPalette`, `KeyboardShortcut` | **Existing** · Search grouped commands and activate one. The host supplies the displayed keys. |
| `Token`, `Tokenizer` | `TagInput`, `MultiSelect`, `FilterChips` | **Partial** · Free text, option lookup and removable filters have distinct models. Test one editable recipient list across all three operations. |
| `TransferList` | `TransferList` | **Partial** · [Transfer and search](../e2e/transfer-list.spec.ts) work in option order. The user cannot rank included items independently. |
| `TreeList`, `Pagination` | `TreeView`, `Pagination` | **Existing** · Check keyboard visibility after a branch changes and page bounds after a collection shrinks. |
| `Schedule` | `EventCalendar`, `MeetingScheduler` | **Partial** · A monthly agenda and selectable slots leave a gap for comparing concurrent events by duration. |
| `Timer`, `Timestamp` | `DurationField`, `ActivityTimeline` | **Gap** · Entering a duration and listing events leave elapsed time and automatically refreshed relative dates to each host. |

## Enter values and decide

| Astryx directories | Limo starting point | Decision and boundary |
| --- | --- | --- |
| `Button`, `IconButton`, `ToggleButton` | `Button`, `Toggle` | **Changed** · [Keep pending focus and pressed state distinct](../e2e/control-states.spec.ts). Give every icon-only action a name. |
| `Toolbar`, `ButtonGroup`, `SegmentedControl` | `Toolbar`, `ButtonGroup`, `Segmented` | **Changed** · [Exercise direction in the toolbar](../e2e/toolbar-navigation.spec.ts). Keep momentary actions separate from persistent choices. |
| `CheckboxInput`, `CheckboxList`, `RadioList`, `Switch`, `Indicator` | `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch` | **Changed** · [Change a hint on an existing choice](../tests/choice-description.test.tsx). Keep the mark inside its owning control. |
| `Field`, `FieldStatus`, `FormLayout`, `InputGroup` | `Field`, `Form`, `Fieldset`, `InputGroup`, `Stack` | **Compose** · Check that descriptions and validation identify the field even after adding an input prefix or a second error. |
| `TextInput`, `TextArea`, `NumberInput` | `Input`, `Textarea`, `NumberField` | **Existing** · Check composition, multiline edits and incomplete numeric drafts before committing on blur. |
| `Selector`, `MultiSelector`, `Typeahead` | `Select`, `MultiSelect`, `Combobox`, `Autocomplete` | **Existing** · Exercise search, clearing and form submission. Check touch presentation separately. |
| `ComplexSelector` | `TreeSelect`, `Cascader` | **Partial** · Tree and path selection provide specific navigation models. Arbitrary composite content needs its own focus contract. |
| `Calendar`, `DateInput`, `DateRangeInput`, `DateTimeInput`, `TimeInput` | `Calendar`, `DateField`, `DateRangePicker`, `DateTimeField`, `TimePicker` | **Partial** · [Validate the full range](../e2e/date-range-picker.spec.ts). The range picker uses an anchored popup even on touch. |
| `FileInput`, `Thumbnail` | `FileDropzone`, `FilePreview`, `UploadQueue` | **Compose** · Keep pick, preview, progress and retry tied to one file identity. Hosts own transfer and cancellation. |
| `Slider`, `Rating` | `Slider`, `RangeSlider`, `Rating` | **Existing** · Check exact keyboard values, endpoints and clear behavior on touch. |
| `Stepper` | `Stepper`, `MultiStepForm` | **Existing** · Revisit a step after validation. Check values, current step and narrow labels. |

## Navigate and reveal

| Astryx directories | Limo starting point | Decision and boundary |
| --- | --- | --- |
| `AppShell`, `TopNav`, `SideNav`, `MobileNav` | `AppShell`, `PageHeader`, `Sidebar`, `Drawer` | **Compose** · The shell accepts separate mobile navigation. Verify the skip target and current destination when changing width. |
| `NavMenu`, `NavIcon`, `Breadcrumbs`, `Outline` | `NavigationMenu`, `WorkspaceSwitcher`, `Breadcrumbs`, `FloatingTableOfContents` | **Compose** · Preserve accessible destination names with custom icons. Check the active heading after content reflows. |
| `TabBar`, `TabList` | `MobileTabBar`, `Tabs` | **Existing** · Distinguish navigation from changing a panel. Test more long destinations than fit on screen. |
| `Dialog`, `AlertDialog`, `BottomSheet`, `Drawer`, `Layer` | `Dialog`, `AlertDialog`, `BottomSheet`, `Drawer` | **Compose** · Check one Escape closes one layer and restores its opener. Portal policy belongs to the host. |
| `ContextMenu`, `DropdownMenu`, `MoreMenu` | `ContextMenu`, `DropdownMenu`, `OverflowList` | **Partial** · Pointer menus and a counted overflow menu are available. A shared touch sheet for the same action list is open. |
| `Tooltip`, `InfoTip`, `HoverCard`, `Popover` | `Tooltip`, `HoverCard`, `Popover` | **Compose** · Use a named trigger. Put interactive content in a surface that accepts focus. |
| `Collapsible`, `Resizable`, `ScrollableArea` | `Collapsible`, `ResizablePanels`, `ScrollArea` | **Existing** · Resize with keys and a pointer, then collapse and reopen. Check the scroll position and visible focus. |
| `Tour` | `ProductTour` | **Partial** · The current walkthrough uses a dialog. Target tracking through scroll and resize remains open. |

## Read, inspect and present

| Astryx directories | Limo starting point | Decision and boundary |
| --- | --- | --- |
| `RichTextEditor`, `RichTextEditorToolbar`, `RichTextEditorLinkPopoverPlugin` | `RichTextEditor` | **Partial** · The editor supports bold, italic and underline. Link creation, editing and removal at the caret need a richer document model. |
| `Markdown`, `Blockquote`, `Citation`, `Link` | `StreamingMarkdown`, `InlineCitation`, `Link` | **Partial** · Quotes and links occur in streamed prose. Inspect incomplete syntax and link handling before expanding the supported grammar. |
| `Code`, `CodeBlock`, `CodeDiff` | `InlineCode`, `CodeBlock`, `DiffViewer` | **Existing** · Read and copy code, then compare old and new line numbers for mixed additions and removals. |
| `Chart`, `ChartAxis`, `ChartGrid`, `ChartLegend`, `ChartSwatch`, `ChartTooltip` | `CombinedChart`, `LineChart`, `BarChart` | **Partial** · [Built-in plots](../src/applications/report-charts.tsx) share geometry and value inspection. Independently configurable axes, guides and series keys remain open. |
| `VegaChart` | `ScatterChart`, `AreaChart` | **Gap** · Limo accepts typed data for specific charts. Keep a general visualization runtime outside the core package. |
| `Carousel`, `Lightbox`, `MediaPlayer`, `Overlay` | `Carousel`, `ImageLightbox`, `MediaPlayer` | **Partial** · Image navigation and native playback are separate. Check a mixed gallery with captions and media controls before claiming coverage. |
| `Avatar`, `AvatarGroup`, `Badge`, `StatusDot` | `Avatar`, `AvatarGroup`, `Badge`, `StatusIndicator` | **Existing** · Check broken images, overlapping names, excess members and status without color. |
| `Banner`, `Toast`, `EmptyState` | `Alert`, `OfflineBanner`, [`ToastProvider`](../site/examples/Toast.tsx), `EmptyState` | **Compose** · Give lasting problems a visible recovery action. Check transient announcements independently. |
| `ProgressBar`, `Skeleton`, `Spinner` | `Progress`, `Skeleton`, `Spinner` | **Existing** · Keep known progress readable and reserve content space while reduced motion suppresses loops. |

## Build the surface

| Astryx directories | Limo starting point | Decision and boundary |
| --- | --- | --- |
| `Layout`, `Grid`, `Stack`, `Center`, `AspectRatio` | `Container`, `Grid`, `Stack`, `AspectRatio` | **Compose** · Use explicit alignment and media dimensions. Five named layout slots remain a host composition. |
| `Card`, `Section`, `Divider` | `Card`, `Separator` | **Compose** · Check nested padding and shared boundaries at zero elevation. |
| `Item`, `List`, `MetadataList` | `DescriptionList`, `SortableList`, `VirtualList` | **Compose** · Choose native lists for static rows. A label and value pair, a reorderable record and a windowed item have different semantics. |
| `Heading`, `Text`, `Icon`, `VisuallyHidden` | `Heading`, `Text`, `LiveRegion` | **Compose** · Preserve heading order and accessible icon names. Use hidden status text only when an announcement is appropriate. |
| `i18n`, `theme` | `LimoLocaleProvider`, [tokens](../src/tokens.css) | **Partial** · English and Simplified Chinese share semantic tokens. Test direction, media contrast and syntax colors independently. |

## Next comparisons in priority order

These are proposed tasks. Each row names a failure that should block acceptance.

| Task | Starting evidence | Reject the result if… |
| --- | --- | --- |
| 1. Read overlapping shifts in day and week views | [Event model](../src/applications/planning-schedule.tsx) | Two concurrent shifts mask one another, a time-zone change moves a shift to the wrong day, or the agenda and grid disagree on duration. |
| 2. Edit a link on formatted text | [Editor marks](../src/editors/rich-text.tsx) | Escape loses the selection, removing a link removes emphasis, or an unsupported URL becomes actionable. |
| 3. Keep a selected row in view across thousands of records | [Grid](../src/applications/data.tsx) | Paging unmounts the focused cell without a successor, a sticky column obscures focus, or sorting moves the selection to another ID. |
| 4. Prioritize recipients after filtering both panels | [Transfer order](../src/foundations/TransferList.tsx) | Moving a visible item changes the relative order of hidden ones, or a host veto announces success. |
| 5. Choose an action or a date range by touch | [Menu](../src/overlays/anchored.tsx) and [range picker](../src/workflows/DateRangePicker.tsx) | A sheet commits a cancelled draft, hides the final action under the keyboard or returns focus to a different trigger. |
| 6. Compare series at a missing observation | [Combined chart](../site/examples/CombinedChart.tsx) | A missing value appears as zero, the line crosses an unknown interval, or pointer, keyboard and touch report different units. |
| 7. Return to an event while a run is active | [Timeline](../src/applications/planning-collaboration.tsx) | A suspended tab drifts from elapsed time, the machine-readable instant changes on locale switch, or each tick interrupts a screen reader. |
| 8. Follow a tour to a moving target | [Current dialog](../src/applications/guidance.tsx) | A step points to an old position after resize, traps focus on a missing target or dismisses unrelated layers. |
