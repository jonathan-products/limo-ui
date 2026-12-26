# Limo UI design standards

Use this file for visual craft, layout, state coverage and accessibility.
Motion language lives in [MOTIONS.md](MOTIONS.md). Per-component acceptance
rows live in [docs/design-review.md](docs/design-review.md). Tokens live in
[`src/tokens.css`](src/tokens.css). Soft is the visual baseline.

Agents start from [AGENTS.md](AGENTS.md). Preserve neighboring controls when
changing a surface. Check the actual component, its gallery example in
`site/examples`, and the catalog entry in `site/catalog.ts`.

## Token-first theming

- Style with Limo CSS custom properties from `src/tokens.css`. Prefer roles
  such as `--limo-bg`, `--limo-surface`, `--limo-subtle`, `--limo-fg`,
  `--limo-muted`, `--limo-border`, `--limo-control-border`, `--limo-accent`,
  `--limo-danger`, `--limo-warning` and `--limo-success`.
- Space with `--limo-space-1` through `--limo-space-6`. Shape with
  `--limo-radius-sm` through `--limo-radius-xl` and `--limo-radius-full`.
  Elevate with `--limo-shadow-sm`, `--limo-shadow-md` and `--limo-shadow-lg`.
- Load `@limo-ui/react/styles.css` once. Put `data-limo-theme="dark"` on
  `<html>` so portaled menus and dialogs inherit the dark roles. Override
  `--limo-*` after the library stylesheet.
- Verify crisp contrast and surface separation in both light and dark themes.
  `--limo-bg` and `--limo-surface` must remain distinguishable. Muted text
  uses `--limo-muted`. Focus uses `--limo-ring`. During theme or selection
  transitions, normal text and its actual background must remain at least 4.5:1
  through intermediate frames as well as at rest. Coordinate foreground and
  surface changes without sacrificing focus or geometric motion. The existing
  [PostHog transition regression](site/cases/posthog/posthog.spec.ts) samples
  both directions and report changes at five transition positions.
- Keep the Soft defaults unless a review records another preset:
  `--limo-unit: 4px`, `--limo-rounding: 1.25`, `--limo-speed: 1`. Precise and
  Fluid remain independent density and motion choices in the Playground.

## Layout, spacing and media

Prevent the recurring polish defects below on every card, pill, gallery and
connector.

- Keep comfortable inner clearance between text, timestamps, badges and the
  card or pill border. Use the spacing tokens. Do not crowd or clip labels
  against the edge.
- Handle long strings and narrow viewports. Set `min-inline-size: 0` on
  shrinking flex and grid children. Wrap with `overflow-wrap: anywhere` or
  truncate with a visible remainder. Prevent unintentional horizontal
  overflow and overlapping pills. Check 320 px and 390 px as well as the
  224–364 px Playground preview widths in
  [docs/design-review.md](docs/design-review.md).
- Landscape and portrait media must fill their containers with an intentional
  aspect ratio and no awkward dead whitespace. Reuse `AspectRatio` or the
  existing `object-fit: cover` frames. `GeneratedImageReveal` and
  `GeneratedImageGallery` reserve a 4 / 3 frame. `FilePreview` may contain
  rather than crop when the whole asset must stay visible.
- Connectors and SVG paths use smooth curves and round joins. `AgentNetwork`
  draws rounded skip turns in `src/ai/agent-network-layout.ts`.
  `WorkflowSurface` connects ports with cubic `curve()` paths. Signature
  strokes use `stroke-linecap: round` and `stroke-linejoin: round`. Avoid
  abrupt jagged turns.

## Complete states and accessibility

Design and test the states that apply to the control:

| State | What to prove |
| --- | --- |
| Idle | The resting control is named, reachable and visually quiet |
| Loading | Busy state is announced. The previous layout does not collapse. Duplicate actions stay blocked |
| Streaming / active | Live output remains readable. Follow the tail only when the reader is already there |
| Pause / stop requested | Show a request without claiming the host has paused or cancelled work. A confirmed terminal result wins and remains inspectable; offer Resume only after the host confirms a resumable pause. Restart is explicit |
| Empty | `EmptyState` or an equivalent named empty region offers the next action |
| Error + retry | `ErrorState` or an inline alert keeps Retry available and does not steal an unrelated draft |

`AIChat` already exposes `loading`, `onStop`, `emptyState`, `error` and
`onRetry`. `AITask` exposes `paused`, `onPause`, `onResume` and `onRetry`.
These are controlled presentation callbacks: the host owns execution and confirms
its state. A click or an accepted request is not proof of a durable pause or
cancellation. If completion races a request, display completion and retain the
result; never offer Resume for a terminal run. A locally paused timer or stopped
stream demonstrates only that local behavior, not a backend task protocol.
Match that completeness when a new surface can wait, fail or be cancelled.

- Keep native semantic controls. Support pointer, keyboard and touch.
- Escape closes the overlay and returns focus to the trigger, including on
  narrow and mobile viewports. Restore the same control after Source,
  dialogs, drawers and case navigation.
- Keep focus rings visible and unobstructed. Use `:focus-visible` with
  `--limo-ring`. Do not clip the outline with `overflow: hidden` on the
  focused control. Decorative layers must not cover the ring.
- Distinguish focus from selection. Do not convey state by color alone.
- Use `--limo-selected` for the quiet fill. Pair it with a persistent mark,
  dot or check inside the control. Keep the focus outline outside it. At
  zero elevation the canvas, raised surface and choice boundary must still
  read independently. Use `--limo-choice-border` on empty choice indicators.
- On coarse pointers give each labeled choice and toolbar command its own
  `--limo-touch-target` (44 px). Make the hint clickable with its control.
  Keep the label as its name and append hint IDs to existing descriptions.
  Updating optional copy must preserve the input node, focus and form value.
- Use a named group of native radio buttons for mutually exclusive cards
  and checkboxes for independent ones. Keep the entire card a single target.
  Put secondary commands outside its label. A disabled choice remains visible.
- When an action row folds, reserve space for the measured count and gaps.
  Track the focused command by stable ID through the menu and back. Before
  measurement or without observation, let real commands wrap. Keep measuring
  copies out of navigation and the accessibility tree.
- Forced colors, RTL, long English, CJK and enlarged text are part of the
  same review. See the acceptance checklist in
  [docs/design-review.md](docs/design-review.md).

## Playground and catalog

- Demonstrate every public component with mock or fictional data in
  `site/examples`. Register it once in `site/catalog.ts`.
- A consumer must import the public API from `@limo-ui/react`, open the
  example and complete the task. Site-only helpers stay out of the package.
- Visitor-facing site copy follows [docs/i18n.md](docs/i18n.md) in English
  and Simplified Chinese.

## Continuity across changes

- Give a message, task, draft, thread or form record a stable ID. A displayed
  index describes its position. Reordering or filtering must preserve the
  original editor, caret and unsent value. Prove this by typing before the move.
- Keep committed data separate from an edit. Escape restores the last saved
  value from every control in the editor. A controlled host can decline a
  change. Preserve its checked, mixed and selected states until it accepts.
- Every temporarily hidden surface needs a submission rule. An inactive
  navigation screen keeps its local draft while excluding its controls from
  focus, validation and form data. A hidden selected row remains selected.
  Label bulk actions with their scope and offer an explicit way to clear it.
- For a content anchor, store physical coordinates relative to the displayed
  artwork. RTL mirrors the controls. The subject of a comment stays put.
  If targets overlap, group their hit areas and keep each thread reachable.
- At 224 px test a long unbroken filename and translated action labels with
  coarse input. Keep the removal and primary actions reachable, truncate only
  the preview, and let the user inspect the complete text. A horizontal grid
  scrolls inside its own boundary.

## Preserve meaning when the presentation changes

- Distinguish closing suggestions, discarding a new draft and cancelling a
  change to an applied value. Test Escape both in the field and from an
  adjacent button. Preserve the selection through equivalent host updates.
  Local editing shortcuts take precedence over site navigation.
- Keep one slot per category. Render unknown observations as gaps, give
  zero a numeric label and expose the same units in the readout and table.
  The visible duration of an event and its minimum hit area are independent.
- When a collection is filtered or windowed, identify records by stable ID.
  Verify selection and a visible keyboard position after sorting, panning
  and resizing. A hidden recipient keeps its place in a filtered reorder.
- A sheet shares the command IDs, disabled state and commit policy of the
  popover. Keep the last action in the visual viewport. A missing tour
  target must leave a usable route forward or out.

## Review

Before handoff, open the Playground, exercise the changed states in a real
browser, and compare light and dark themes. Capture the screenshots required
by [AGENTS.md](AGENTS.md). Update the matching row in
[docs/design-review.md](docs/design-review.md) when interaction or motion
changes.
