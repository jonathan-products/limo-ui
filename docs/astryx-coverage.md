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
| `PowerSearch` | `PowerSearch`, `FilterBuilder` | **Changed** · [PowerSearch regression](../e2e/draft-link-gap.spec.ts). Dismiss suggestions while keeping text and selection. Cancel an existing token edit back to its opener. |
| `CommentPin` | `CommentPin`, `CommentThread` | **Changed** · [Switch between overlapping discussions](../e2e/comment-pin.spec.ts). Keep each unsent reply with its thread. The host supplies image coordinates. |
| `Chat` | `ChatComposer`, `ChatMessageList`, `AIChat` | **Changed** · [Edit a long paste](../e2e/composer-clips.spec.ts) independently of the prompt. [Read older messages](../e2e/chat-message-list.spec.ts) as a new reply arrives. Dictation and rich inline tokens remain separate work. |
| `Table` | `Table`, `DataGrid`, `VirtualList` | **Changed** · [DataGrid regression](../e2e/grid-window.spec.ts). Page to the last record in a fixed-height window, sort it to the top and resize past the frozen column limit. |
| `ListInput` | `RepeatingFields` | **Changed** · [Change contact priority](../e2e/repeating-order.spec.ts) with a grip or keyboard. Check focus, values and cancellation by record ID. |
| `NavigationStack` | `NavigationStack` | **Changed** · [Save a nested setting and go back](../e2e/navigation-stack.spec.ts). Retain the parent draft and restore the opener. Edge swipe remains open. |
| `OverflowList` | `OverflowList` | **Changed** · [Shrink an action row](../e2e/overflow-list.spec.ts) while a command has focus. The component owns the overflow menu for commands. |
| `SelectableCard`, `SelectableCardGroup` | `SelectableCardGroup` | **Changed** · [Choose a delivery option and independent channels](../e2e/selectable-card-group.spec.ts). The group supplies the radio or checkbox semantics. |
| `ClickableCard` | `Card`, `Link` | **Partial** · An explicit link works inside a card. A whole-card action must also preserve nested controls and text selection. |
| `CommandPalette`, `Kbd` | `CommandPalette`, `KeyboardShortcut` | **Existing** · Search grouped commands and activate one. The host supplies the displayed keys. |
| `Token`, `Tokenizer` | `TagInput`, `MultiSelect`, `FilterChips` | **Partial** · Free text, option lookup and removable filters have distinct models. Test one editable recipient list across all three operations. |
| `TransferList` | `TransferList` | **Changed** · [TransferList regression](../e2e/transfer-priority.spec.ts). Move matched recipients in the included panel. Unmatched and locked positions stay reserved. |
| `TreeList`, `Pagination` | `TreeView`, `Pagination` | **Existing** · Check keyboard visibility after a branch changes and page bounds after a collection shrinks. |
| `Schedule` | `EventCalendar`, `MeetingScheduler` | **Changed** · [EventCalendar regression](../e2e/planning-time.spec.ts). See three parallel shifts, inspect a duration, move across midnight and change time zone without changing the instant. |
| `Timer`, `Timestamp` | `DurationField`, `ActivityTimeline` | **Changed** · [ActivityTimeline regression](../e2e/planning-time.spec.ts). Read and copy an exact instant, recover elapsed time after suspension and freeze the completed run. |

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
| `Calendar`, `DateInput`, `DateRangeInput`, `DateTimeInput`, `TimeInput` | `Calendar`, `DateField`, `DateRangePicker`, `DateTimeField`, `TimePicker` | **Changed** · [DateRangePicker regression](../e2e/touch-sheet.spec.ts). Keep the range provisional in either a popup or a touch sheet. Check disabled dates across the entire range. |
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
| `ContextMenu`, `DropdownMenu`, `MoreMenu` | `ContextMenu`, `DropdownMenu`, `OverflowList` | **Changed** · [DropdownMenu regression](../e2e/touch-sheet.spec.ts). Use the same action IDs in a popover or a touch sheet. Context menus retain their existing presentation. |
| `Tooltip`, `InfoTip`, `HoverCard`, `Popover` | `Tooltip`, `HoverCard`, `Popover` | **Compose** · Use a named trigger. Put interactive content in a surface that accepts focus. |
| `Collapsible`, `Resizable`, `ScrollableArea` | `Collapsible`, `ResizablePanels`, `ScrollArea` | **Existing** · Resize with keys and a pointer, then collapse and reopen. Check the scroll position and visible focus. |
| `Tour` | `ProductTour` | **Changed** · [ProductTour regression](../e2e/touch-sheet.spec.ts). Track a target, skip a missing step and dismiss nested details before ending the tour. |

## Read, inspect and present

| Astryx directories | Limo starting point | Decision and boundary |
| --- | --- | --- |
| `RichTextEditor`, `RichTextEditorToolbar`, `RichTextEditorLinkPopoverPlugin` | `RichTextEditor` | **Changed** · [RichTextEditor regression](../e2e/draft-link-gap.spec.ts). Edit a safe URL on a partial selection, cancel, and remove it while keeping emphasis. |
| `Markdown`, `Blockquote`, `Citation`, `Link` | `StreamingMarkdown`, `InlineCitation`, `Link` | **Partial** · Quotes and links occur in streamed prose. Inspect incomplete syntax and link handling before expanding the supported grammar. |
| `Code`, `CodeBlock`, `CodeDiff` | `InlineCode`, `CodeBlock`, `DiffViewer` | **Existing** · Read and copy code, then compare old and new line numbers for mixed additions and removals. |
| `Chart`, `ChartAxis`, `ChartGrid`, `ChartLegend`, `ChartSwatch`, `ChartTooltip` | `CombinedChart`, `LineChart`, `BarChart` | **Changed** · [CombinedChart regression](../e2e/draft-link-gap.spec.ts). Inspect both series at an unknown month. General-purpose axis and guide configuration remains outside this task. |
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

## Paired interaction review

The starting Limo tree was [ba4d9bb](https://github.com/jonathan-products/limo-ui/commit/ba4d9bba7e356ed5e917783985c957a145ea52c9).
The December 2026 review used the public Astryx Storybook in Chromium and
the Limo gallery in a separate browser context. Those live stories can
change independently of the pinned source above. The links open the
reference tasks. Only Limo screenshots are stored here.

| Task | What to repeat in Astryx | What to check in Limo |
| --- | --- | --- |
| 1. Overlapping shifts | [Open the May week](https://astryx.atmeta.com/storybook/?path=/story/lab-schedule--overlapping-events), inspect the parallel Monday reviews and advance one week. With five simultaneous events some labels shrink to initials. | [Event Calendar](../site/examples/EventCalendar.tsx) uses horizontal time and separate lanes. Select Design demo in Shanghai. Its 10:00–13:00 interval becomes 18:00–21:00 the previous day in Los Angeles. The agenda still reports three hours. |
| 2. Links across styles | [Open the release notes link](https://astryx.atmeta.com/storybook/?path=/story/richtext-richtexteditor--with-link-popover-plugin), edit the URL and remove it. The address controls are local to the text. | [Rich Text Editor](../site/examples/RichTextEditor.tsx) keeps the address row inside the editor. Cancel after a paragraph break and inspect the selection. Unlink the bold heading. The emphasis stays. A disallowed address cannot become actionable. |
| 3. Long tables | Scroll [the fixed window](https://astryx.atmeta.com/storybook/?path=/story/core-table-virtualization--fixed-height-windowing) from the first products into the hundreds. Scroll [the pinned grid](https://astryx.atmeta.com/storybook/?path=/story/core-tablegrid--pinned-column) sideways. Name stays visible. | In [Data Grid](../site/examples/DataGrid.tsx), choose 5,000 rows. Page down, go to the end, select R-5000 and sort it to the top. Narrow until pinning would hide the active cell. Release the pin and keep a visible focus target on that record. |
| 4. Filtered ordering | [Move Field 002](https://astryx.atmeta.com/storybook/?path=/story/core-transferlist--searchable) above 001 with Space and Arrow Up. Enter a filter. The reorder handles disappear in this example. | In [Transfer List](../site/examples/TransferList.tsx), choose Recipients and filter both sides to Web. Raise Theo with Alt+Arrow Up or the chevron. Clear the included filter. Sofia and Ravi still occupy slots two and four. A declined update must remain silent. |
| 5. Touch actions and dates | Tap Share in [Project actions](https://astryx.atmeta.com/storybook/?path=/story/core-dropdownmenu--action-sheet-presentation). In [Trip dates](https://astryx.atmeta.com/storybook/?path=/story/core-daterangeinput--touch-sheet), pick one day and tap outside. July 3–9 remains applied. | [Dropdown Menu](../site/examples/DropdownMenu.tsx) and [Date Range Picker](../site/examples/DateRangePicker.tsx) opt in to responsive presentation. Open with touch, cancel March 16–18 and reopen. Only Apply changes March 11–14. Keep both actions above a reduced visual viewport. |
| 6. Missing observations | Inspect March in [the combination plot](https://astryx.atmeta.com/storybook/?path=/story/charts-marks-combo--bars-and-line), then June 10 in [the broken line](https://astryx.atmeta.com/storybook/?path=/story/charts-marks-line--missing-data). The latter reports no data. | [Combined Chart](../site/examples/CombinedChart.tsx) pairs both cases. March has $46,000 in sales with no target. April has a $36,000 target with no sales observation. Inspect both by pointer, keyboard and touch and compare the table. A real zero keeps its unit. |
| 7. A live run | Hover [the timestamp](https://astryx.atmeta.com/storybook/?path=/story/core-timestamp--live-updating) for the exact time and copy affordance. Wait for [the timer](https://astryx.atmeta.com/storybook/?path=/story/core-timer--default) to advance and check its duration. | In [Activity Timeline](../site/examples/ActivityTimeline.tsx) inspect the instant, switch languages, resume and finish a run. A suspended page derives the elapsed duration from its start. The two earlier timestamps survive restarting. |
| 8. A moving target | In [the scrolled tour](https://astryx.atmeta.com/storybook/?path=/story/lab-tour--scrolled-anchor), advance to Export. The target scrolls into view. Scroll it out and check that the callout leaves the previous position. | [Product Tour](../site/examples/ProductTour.tsx) follows the actual rectangle. Resize, move or hide the control. A missing anchor leaves navigation available. Escape returns from Filter details first and from the tour second. |
| 9. A new search | In [Power Search](https://astryx.atmeta.com/storybook/?path=/story/core-powersearch--default), enter `stat`. Two Escapes keep the characters. Arrow Down opens suggestions again. | In [Power Search](../site/examples/PowerSearch.tsx), repeat with a selection inside the word. Preserve the range and applied queue filters. Cancel filter explicitly discards the draft. Escape during an existing edit restores its token. |

### Evidence and limits

For each row, use the browser regression linked in the inventory and the
matching [acceptance row](design-review.md). The project CI job runs these
with the root unit and browser suites. Review the settled light and dark
states alongside the assertions about intermediate frames and focus.
The comparison covers these tasks. It does not establish parity for a full
document engine, variable-height grid rows, general chart composition or
every mobile browser.

| Gallery | Desktop · English | Touch · Simplified Chinese |
| --- | --- | --- |
| [`EventCalendar`](../site/examples/EventCalendar.tsx) | [Before](images/interaction-review/before-EventCalendar-en-1280.png) · [After](images/interaction-review/EventCalendar-en-1280.png) | [Before](images/interaction-review/before-EventCalendar-zh-CN-390.png) · [After](images/interaction-review/EventCalendar-zh-CN-390.png) |
| [`RichTextEditor`](../site/examples/RichTextEditor.tsx) | [Before](images/interaction-review/before-RichTextEditor-en-1280.png) · [After](images/interaction-review/RichTextEditor-en-1280.png) | [Before](images/interaction-review/before-RichTextEditor-zh-CN-390.png) · [After](images/interaction-review/RichTextEditor-zh-CN-390.png) |
| [`DataGrid`](../site/examples/DataGrid.tsx) | [Before](images/interaction-review/before-DataGrid-en-1280.png) · [After](images/interaction-review/DataGrid-en-1280.png) | [Before](images/interaction-review/before-DataGrid-zh-CN-390.png) · [After](images/interaction-review/DataGrid-zh-CN-390.png) |
| [`TransferList`](../site/examples/TransferList.tsx) | [Before](images/interaction-review/before-TransferList-en-1280.png) · [After](images/interaction-review/TransferList-en-1280.png) | [Before](images/interaction-review/before-TransferList-zh-CN-390.png) · [After](images/interaction-review/TransferList-zh-CN-390.png) |
| [`DropdownMenu`](../site/examples/DropdownMenu.tsx) | [Before](images/interaction-review/before-DropdownMenu-en-1280.png) · [After](images/interaction-review/DropdownMenu-en-1280.png) | [Before](images/interaction-review/before-DropdownMenu-zh-CN-390.png) · [After](images/interaction-review/DropdownMenu-zh-CN-390.png) |
| [`DateRangePicker`](../site/examples/DateRangePicker.tsx) | [Before](images/interaction-review/before-DateRangePicker-en-1280.png) · [After](images/interaction-review/DateRangePicker-en-1280.png) | [Before](images/interaction-review/before-DateRangePicker-zh-CN-390.png) · [After](images/interaction-review/DateRangePicker-zh-CN-390.png) |
| [`CombinedChart`](../site/examples/CombinedChart.tsx) | [Before](images/interaction-review/before-CombinedChart-en-1280.png) · [After](images/interaction-review/CombinedChart-en-1280.png) | [Before](images/interaction-review/before-CombinedChart-zh-CN-390.png) · [After](images/interaction-review/CombinedChart-zh-CN-390.png) |
| [`ActivityTimeline`](../site/examples/ActivityTimeline.tsx) | [Before](images/interaction-review/before-ActivityTimeline-en-1280.png) · [After](images/interaction-review/ActivityTimeline-en-1280.png) | [Before](images/interaction-review/before-ActivityTimeline-zh-CN-390.png) · [After](images/interaction-review/ActivityTimeline-zh-CN-390.png) |
| [`ProductTour`](../site/examples/ProductTour.tsx) | [Before](images/interaction-review/before-ProductTour-en-1280.png) · [After](images/interaction-review/ProductTour-en-1280.png) | [Before](images/interaction-review/before-ProductTour-zh-CN-390.png) · [After](images/interaction-review/ProductTour-zh-CN-390.png) |
| [`PowerSearch`](../site/examples/PowerSearch.tsx) | [Before](images/interaction-review/before-PowerSearch-en-1280.png) · [After](images/interaction-review/PowerSearch-en-1280.png) | [Before](images/interaction-review/before-PowerSearch-zh-CN-390.png) · [After](images/interaction-review/PowerSearch-zh-CN-390.png) |

### Changing input methods in WebKit

After a tap on [April](images/interaction-review/wk-april.png), one Shift+Tab
moves focus and the readout to [March](images/interaction-review/wk-march.png).
Hovering April temporarily changes the readout. Leaving the plot restores March.
In the virtual grid, [select R-0002](images/interaction-review/wk-select.png)
and pan to the end. Preserve the [pinned checkbox](images/interaction-review/wk-pan.png)
while it fits. In a [220 px container](images/interaction-review/wk-compact.png)
release the pin and move focus to the visible cell in the same selected row.
From Cancel filter, Escape returns to the [draft](images/interaction-review/wk-draft.png).
These are macOS WebKit captures with touch emulation and a 390 px viewport.
