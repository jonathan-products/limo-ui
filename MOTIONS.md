# Limo UI motion standards

Use this file for motion language, spatial continuity, data-arrival feedback
and ambient AI effects. Visual craft lives in [DESIGN.md](DESIGN.md). The
original Chinese motion contract remains in [AGENTS.md](AGENTS.md) under
**Limo UI 组件动效规范**. This document restates that contract in English and
adds the sequenced, glow and reduced-motion rules used for later work. If the
two ever diverge, keep both guarantees: do not drop a rule from `AGENTS.md`.

Per-component motion rows live in [docs/design-review.md](docs/design-review.md).
Shared height and marker behavior lives in [`src/motion.css`](src/motion.css)
and [`src/AdaptiveHeight.tsx`](src/AdaptiveHeight.tsx).

Every state change should let a person answer three questions. What just
happened? Where did it go? What can I do next?

## Principles

1. **Respond first, then transition.** Update data, accessible names,
   selection, focus and available actions in the same interaction. Motion
   only explains the before and after. Typing, shortcuts, repeated arrow
   keys, dragging and cancel must not wait for an animation to finish.
   Decorative icons, separators and static body copy stay still.
2. **Keep the same object continuous.** When selection moves inside a group,
   one persistent marker connects the start and end. Text, hit targets and
   actual focus stay stable. Tree View separates selection, keyboard focus
   and branch expansion. Run Trace points at the new row and its details
   together. One-time Code moves one focus ring with the native caret.
3. **Let space follow content.** Content-driven height changes interpolate
   in both directions: menus, disclosure, wrapping, filter-to-empty, load
   completion, errors, file add/remove and streaming updates. Keep the
   action origin and reading position. Later content moves with the
   boundary. When height is unchanged, update only the necessary selection
   or content feedback. Popovers appear from the real anchor. Drawers enter
   and leave along their edge.
4. **Make data inspectable.** Distinct marks, nodes and links can be
   explored on their own. Hover, keyboard focus and touch locate the same
   datum, sync the legend, and show the name, exact value, unit or share.
   Keep totals, units and a meaningful remainder. Highlighting must not
   change proportions, hit areas or layout. Leaving restores a still-valid
   focus or selection and offers a clear exit.
5. **Allow interruption.** Retarget from the current on-screen state to the
   latest goal. Rapid reverse, cross-row selection and async write-back must
   not queue, rewind to the start, submit twice or leave a ghost focus.
   On close, remove interaction and accessibility immediately, then release
   leftover visuals after the exit. Show only one valid panel.

## Timing and implementation

- Prefer existing CSS variables. Soft micro-feedback uses `--limo-fast`
  (130 ms). Spatial change uses `--limo-duration` (220 ms), usually with
  `--limo-ease`. Reserve `--limo-spring` for controls with a physical feel.
- Follow real geometry, RTL and the placement resolved after collision.
  Interactive motion stays within 300 ms by default. User-controlled speed,
  timers, loading and narrative scenes are judged separately.
- Transition `transform`, `opacity` and local color. Name the properties.
  Do not use `transition: all`, guessed max-heights or scaled text to fake
  layout. Measure only the smallest necessary region. Reuse
  `AdaptiveHeight` or an existing native / Base UI height mechanism.
  Observe natural content, change the outer shell, and interpolate nested
  height once. First paint, SSR, restore-from-hidden and environments
  without `ResizeObserver` must remain readable and usable.
- Enable hover travel only for a fine pointer that supports hover.
- In Soft, a pointer press on an enabled action uses `--limo-press`
  (85 ms) to approach 0.98 scale. Release or cancellation retargets from the
  current scale. A keyboard press retains the resting geometry. Check the
  next command's bounds before, during and after the gesture.
- Switch opposite foreground and opaque surface colors together in one
  frame. Animate a separate hover or press layer's opacity. Sample contrast
  in both directions at 0, 25, 50, 75 and 100 percent of actual CSS timing.
- Escape cancels a pending pointer open even before popup mount. Releasing
  that press must leave the menu closed. A fresh press can open it again.
  Test both a held pointer and a completed click before the first paint.
- Let direct preview resizing follow the range input immediately. Reuse the
  mounted example. Recompute fit without a second width animation or a
  replay of the example's entrance. Only the selection marker travels when
  a user moves between single-choice cards.
- Under `prefers-reduced-motion: reduce`, `src/tokens.css` sets
  `--limo-speed: 0`. Arrive at the final layout immediately. Drop travel,
  rotation, bounce and looping. Keep state, exact values, text and a
  visible focus ring. Do not reset business timers or delay close.

## Spatial continuity and choreography

- Prefer spatial continuity and causality over generic fades and slides.
  When cards reorder or an item expands from a trigger, keep identity
  continuous. `SortableList` and `AgentPlanEditor` slide displaced rows
  from their visible positions. Shared-element or FLIP-style position
  transitions are appropriate when the same object moves.
- Sequence the choreography. Finish, or nearly finish, the container
  transition before inner metrics, charts and child cards enter. When a
  stagger is needed, use a short interval of about 40–60 ms. Zero the
  stagger under reduced motion.
- Direct manipulation stays under user control. Sliders, drawers, crop
  handles and workflow drags track the pointer. Do not ease the caret or a
  manual resize.

## Choosing an interaction

Import `@limo-ui/react/styles.css` once. Prefer a component that already
owns the interaction. Use the same building blocks for a custom host.
Give the smallest changing layer one owner. In particular, never put a
second transform on a dragged handle or a repositioned popup.

| Relationship | Public surface | What moves |
| --- | --- | --- |
| Drill in or return | `NavigationStack` or `data-limo-enter="push"` / `"pop"` | The destination comes from the logical end or start. Return travels less. |
| Move through a vertical index | `data-limo-enter="next"` / `"previous"` | Follow the rows on desktop. Compact or coarse-pointer navigation follows the reading axis. |
| Open a different section | `data-limo-enter="section"` | The content settles below stationary navigation. |
| Move between steps | `Tabs`, `ProductTour`, `useLimoMotion` with `step` | Follow measured tab positions or the direction of a numeric step. |
| Change results, reveal a group, open a workspace | `filter`, `lift`, `reveal` | Change ink in place, lift a group, or retract a decorative cover without moving controls. |
| Hover, press and release | `Button`, `Toggle` or `data-limo-motion="press"` | Shade a separate layer for fine pointers, compress on press and release from the current scale. |
| Open a menu, dialog or sheet | `DropdownMenu`, `Dialog`, `Drawer` or `data-limo-motion="anchor"`, `"dialog"`, `"drawer"` | Follow the resolved side, center or physical edge. |
| Follow a finger | `SwipeActions`, `PullToRefresh`, `useTouchGesture` | Track direct input. Keep the native scroll axis available. Only ease after release. |
| Expand or collapse | `AdaptiveHeight`, `Accordion` | Resize the outer shell to natural content. |
| Select or reorder | `useRowSelection`, `ReorderList` | Move one marker or the displaced keyed rows. Keep the original controls. |
| Confirm or reject | `confirm` / `invalid` | Pop the checkmark or nudge the error icon. Keep the actual message and field still. |
| Load and update | `Skeleton`, `Progress`, `NumericTicker`, `ToastProvider` | Preserve reserved space and announce the latest value or status. |

### React and imperative calls

Use a stable ref and a key representing the **change**, independent of the
draft text. A numeric key infers reverse travel. Set `reverse` explicitly
for ordered strings. A `selector` can target a child of the ref, for
example the natural layer inside an adaptive shell.

```tsx
import { useLimoMotion } from "@limo-ui/react"

function Step({ index, text }: { index: number, text: string }) {
  const ref = useLimoMotion<HTMLParagraphElement>(index, { preset: "step" })
  return <p ref={ref}>{text}</p>
}
```

For an event, call `animateLimo(icon, { preset: "confirm" })`. It returns
a cancelable Web Animation when available. Use a stationary layer whose
resting transform is none and opacity is one. The exception is `reveal`.
Use it on an empty, aria-hidden `.limo-reveal` layer within a positioned,
isolated surface. It rests at zero opacity and never receives pointer input.
A new call on the same layer
samples its visible frame. `disabled: true` cancels. Business state, focus,
loading and input never depend on animation completion. The React wrapper
also cancels on unmount. The package has no dependency on a site router.

For touch, call `const cancel = useTouchGesture(ref, { start, move, end })`.
Return false from `start(event)` over unrelated controls. In
`move(dx, dy, active)`, claim the intended axis by returning true after
the 8 CSS pixel threshold. Deltas are relative to the touch origin.
`end(cancelled)` runs once for a claimed gesture. Handle cancellation
without committing. Bind `cancel` to Escape and offer a button alternative.
See [swipe and refresh](src/applications/guidance-gestures.tsx).

For [ReorderList](src/ReorderList.tsx), supply a new `items` array with
stable, unique string IDs and matching direct, keyed `li` children. The
host commits the order. Only an actual permutation animates and `motion={false}`
cancels the offsets. Use a drag handle with a keyboard alternative.

### CSS hosts

Set [data-limo-enter](src/motion/navigation.css) on a parent and insert a
new direct `main` or `.limo-enter` child for a new destination. Omit the
attribute for a cold load. Keep navigation controls outside the moving
layer and bound horizontal overflow at the viewport. An `aria-busy="true"`
placeholder stays still.

[Surface recipes](src/motion/surfaces.css) use the same lifecycle as Base UI.
Set `data-starting-style` at mount, remove it after first paint, then apply
`data-ending-style` on dismissal. Make the old surface inert and return focus
immediately. The host owns positioning, focus, dismissal and unmounting,
including an immediate path when there is no transition. Apply transforms
to an inner layer. For anchors supply the final `data-side` and
`--transform-origin`. For drawers use the physical side and `data-swiping`
with `--drawer-swipe-movement-x` or `--drawer-swipe-movement-y`. Use
`data-limo-instant` to skip travel. Reserve `::before` on custom press targets.

## Site navigation

- Derive intent from the source and destination in [site navigation](site/navigationMotion.ts).
  Only unrelated section changes briefly retain outgoing pixels. The site
  [snapshot rules](site/navigation-motion.css) keep the new content clickable.
  A late snapshot callback must never replace a newer route.
- Follow the actual component index order. On a component page keep tabs,
  heading and scroll position stable. Move the selected panel along the
  reading axis and let adaptive height follow. On interruption, continue
  from the visible frame. Update a collection once per selection.
- Direct app loads, keyboard navigation, zero speed and reduced motion skip
  site travel. Search text, language, theme, drafts and preview width never
  restart it. Animate a case only when content resolves, independently of
  the toolbar. Leave both axes intact during the entrance.
- Static guides inline the same navigation CSS. Native links work without
  JavaScript. The package never installs global document transitions.

## Data-arrival feedback

Use purposeful arrival feedback when a value actually changes:

- `NumericTicker` rolls in the direction of the change, keeps neighboring
  controls stable, announces only the latest formatted value, and settles
  immediately under reduced motion or when the old text cannot fit.
- Charts and traces may draw a line or series in once when data first
  arrives. Later inspections highlight the existing mark. They do not
  replay the entrance. See `LineChart`, `Sparkline` and `RunTrace` in
  [docs/design-review.md](docs/design-review.md).
- Do not animate every table cell, virtualized row or static heading.

## AI running-state, ambient glow and expressive motion

- Running-state motion on existing AI components is opt-in. Calm defaults
  stay calm. `AIOrb` defaults `active` to `false`. Hosts wrap a surface
  with `BorderBeam` or `VoiceAura` only when the run should be visible.
- Pause the effect when the host confirms the relevant state. `ThinkingOrb`
  accepts `paused`; `AITask` stops its running indicator when its controlled
  `paused` prop is true. `BorderBeam` and `VoiceAura` expose `active` so the
  host can halt the loop. These visual controls do not confirm that backend
  work has paused or stopped; follow the state contract in [DESIGN.md](DESIGN.md).
- Subside when the run completes or returns to idle. `BorderBeam` fades
  out and can report `onFadeOutEnd`. Do not leave a looping glow on a
  finished or idle surface.
- Prefer lightweight CSS or inline SVG over a heavy runtime or WebGL
  dependency unless the effect genuinely needs it. `BorderBeam` and
  `VoiceAura` are CSS. `AIOrb` is inline SVG. `ThinkingOrb` uses canvas
  only for its own indicator.
- Decorative motion, glow and filter layers are `aria-hidden="true"` and
  `pointer-events: none`. Keep them behind crisp foreground text and
  icons. Never blur text. Never clip or cover a focus ring.
  `BorderBeam` drops the moving edge behind the host on `:focus-within`.
  `VoiceAura` paints its effect at `z-index: -1`.

## Reduced motion

Every animated component, transition, stagger and ambient glow must degrade
under `prefers-reduced-motion: reduce`:

- Snap to the final state. Zero stagger. Stop looping.
- Keep a static, calm tinted halo or ring where the running state still
  needs a visible cue. `BorderBeam` shows a static edge. `VoiceAura` keeps
  a static level indication. `ThinkingOrb` draws one representative frame.
- Preserve status text, exact values, keyboard operation and focus return.
- Repeat the matching [docs/design-review.md](docs/design-review.md) row
  with reduced motion before handoff.

## Preserve the reader and the editor

When older messages arrive, hold the first visible message at the same
offset. Measure variable heights and compensate immediately, including
after a resize. If the host removes the anchor, prefer a surviving neighbor.
Restore focus only if the removed content held it. A locale change or
window recycling must never announce a reply. At the live edge, continue
following the newest output.

On drill-down, use the inline axis and the active page's natural height.
On return, restore the opener before motion finishes. Inactive pages leave
the hit test, accessibility and form trees immediately. Switching reduced
motion on during travel must settle the current page without replay.

Move a reorder preview with the original keyed controls. Escape reverses
from the current position. Dragging follows the pointer directly. Keyboard
and tap alternatives provide the same final order without dragging. Keep
the moved handle focused when a step button reaches its limit.

## Review

Measure the start, an intermediate frame, the end and a mid-flight reverse.
Confirm there is no clipping, ghosting, lost focus or second bounce. Recheck
narrow viewports, light and dark themes, long labels, RTL, forced colors,
touch and reduced motion. Distinguish browser emulation from a real device.
