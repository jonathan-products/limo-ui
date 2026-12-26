# Verified lessons

Read the cases relevant to the change. Each entry needs a trigger, an observable
failure, a repeatable check and a source. A daily report may propose a change to
this file. Review the diff before accepting it.

## Measure reordering in the list and on the page

In [the first transfer check](https://github.com/jonathan-products/limo-ui/blob/d23a8ae327f8683296dee45009cf3a98dcc59166/e2e/transfer-priority.spec.ts),
filtering both columns changed the height of the centered preview. WebKit
recorded a starting viewport position up to 23 px above the settled one.
In ten traces the checkbox returned to the same offset in its list.
Let both columns reach their natural height before measuring the baseline.
Interrupt the row while it moves and check the [return position](../e2e/transfer-priority.spec.ts)
against both origins. Opposing offsets on the row and list can cancel out
on screen while leaving the item in the wrong slot.

## Switch input methods without repairing focus in the test

On [46778a2](https://github.com/jonathan-products/limo-ui/commit/46778a277a61dff8abdb9144642a2d5e0af5a8af)
macOS WebKit could read April after tapping its SVG child, then read April
again on Shift+Tab. A tap could also check a virtual row while leaving
focus on the table. Test the [chart](../e2e/draft-link-gap.spec.ts) by
asserting focus immediately after the tap and sending Shift+Tab through
the page keyboard. A locator press can silently focus its target first.
For the [grid](../e2e/grid-window.spec.ts), pan the checked row across
the viewport and verify the visible successor and retained selection.
When navigating to a button, use the platform's keyboard convention and
assert its name and focus before proceeding.

## A focus handoff ends with its state change

In [the Sentry journey](https://github.com/jonathan-products/limo-ui/actions/runs/51977659930/job/160706696950),
resolving BOX-162 and immediately simulating another error left the issue
open. The previous action scheduled focus on Reopen in the next animation
frame, after Simulate error already had it. Enter reopened the issue.
Commit the status button and its focus together. In the [case regression](../site/cases/sentry/sentry.spec.ts),
move focus to the next command before paint and check it again after the
frame. Send Enter via the keyboard and check the resulting status.
The [Home journey](../e2e/case-team-journeys.spec.ts) also checks the
translated actions, activity history and return focus.

## Check which state owns Escape

In the [earlier search](https://github.com/jonathan-products/limo-ui/blob/ba4d9bba7e356ed5e917783985c957a145ea52c9/src/applications/PowerSearch.tsx)
dismissing suggestions called the same reset as cancelling a token edit.
Typing `stat` and pressing Escape lost the query. An input-only fix still
lost it after Tab to Cancel. Repeat both paths, reopen the list and explicitly
discard. Check the caret, applied results and focus after each step.
The [browser regression](../e2e/draft-link-gap.spec.ts) also exercises the
editor shortcut against the real site search listener. A component-only
test missed the global search taking focus from the URL field.

## Count the examples users can actually open

On 2026-12-18 [#22](https://github.com/jonathan-products/limo-ui/pull/22)
added Empty State. At [6757578](https://github.com/jonathan-products/limo-ui/commit/6757578)
the gallery and checked rows held 52 examples while the README, summary and
Current heading still said 51. [#23](https://github.com/jonathan-products/limo-ui/pull/23)
updated all four counts. The regression test failed on that older tree and
passed after the correction.

Run `npm test -- tests/harness.test.ts` after changing a catalog entry, even
when a merge resolved cleanly. Check each example file and route, every listed
title and each section count. Inspect the CSS entry too. A local example can
render while an installed consumer lacks its stylesheet.

## Keyboard focus can move out of view

[Tree View #9](https://github.com/jonathan-products/limo-ui/pull/9) tests a
preselected item in a constrained scroll area. Tab into the tree and check
the active descendant **and** its bounding rectangle against the viewport.
Reuse this check for virtualized lists and composite controls.
See [the browser test](../e2e/tree-view.spec.ts).

## Check the entire date interval

[Date Range Picker #8](https://github.com/jonathan-products/limo-ui/pull/8)
covers selectable endpoints with a disabled day between them. Check the
calendar, Apply button, error message and submitted value against the same
calendar-day rule. See [the regression cases](../tests/date-range-picker.test.tsx).

## Constrain the featured gallery without clipping its content

Trigger: a 320 × 740 touch viewport with reduced motion and a stable scrollbar
slot. In [#106](https://github.com/jonathan-products/limo-ui/pull/106), Orca,
Dify, Airtable and Slack exceeded the existing 130 px card limit on Linux.
[Home gallery regressions](../e2e/home-cases.spec.ts) cover a further 15 px
narrowing, both languages and themes, text overflow and the final keyboard
focus target. Keep the slot and the limit; do not hide text to pass the test.

## Check actions and contrast during the interaction

In [#105](https://github.com/jonathan-products/limo-ui/pull/105), a short
phone viewport clipped Airtable actions; the original PostHog theme-switch
first frame also fell to 1.03:1 contrast despite acceptable settled colors.
[Airtable's short-phone test](../site/cases/airtable/airtable.spec.ts) checks
both actions and focus at 320 × 640 and 320 × 480. The
[PostHog transition test](../site/cases/posthog/posthog.spec.ts) samples the
actual color transitions and requires 4.5:1. Test interruption and reduced
motion separately; delays or relaxed thresholds would not fix the transient.

The same failure appeared on shared controls at `3f3edb4`. Interpolating
opposite ink and fill values briefly erased text in a field and on a button.
The [control regression](../e2e/control-states.spec.ts) samples actual
foreground and background colors on actions, input and select. Restoring
the two color transitions in a disposable build reproduces the failure.

## Preserve identity through presentation changes

Adding a hint to an already checked, aria-named switch or checkbox replaced
the element and lost its value and focus. The [choice tests](../tests/choice-description.test.tsx)
change the hint while the original node is focused and verify its identity,
checked state and description. For [responsive commands](../e2e/overflow-list.spec.ts),
folding and unfolding could land on a neighbor when focus was tracked by
position. Follow the same action ID across both boundaries. Also try
[Escape during pointer down](../tests/menu-immediate-escape.test.tsx).
A scheduled menu could open on release after the user had dismissed it.

## Check direction keys in a second engine

In WebKit 26.5, a native range in RTL grew toward the left by pointer but
ArrowLeft decreased its value. In the [width test](../e2e/preview-width.spec.ts),
move from 224 to 225, shrink the host below 224, press Left again and restore
the space. The preview and range must both return to 225. An ineffective key
must never replace a saved preference with a temporary limit.

The same engine stopped at a disabled final radio. On other arrow moves
focus could change without a visible outline. The [choice card test](../e2e/selectable-card-group.spec.ts)
checks focus, selection, visible outline, reversal and the next Tab stop
separately. Compare to a bare native group when investigating differences.

## Keep release evidence tied to the same candidate

For case releases such as [#105](https://github.com/jonathan-products/limo-ui/pull/105),
missing suites or mixed job revisions could otherwise masquerade as a green
release. [The CI harness](../tests/ci.rb) runs the real workflow loops with
omitted, duplicated and failing suites and exercises missing, skipped,
cancelled and mismatched candidate outputs. The final gate and its source SHA
are evidence of CI, not evidence of a successful Pages deployment or a public
interaction. Check those separately.

## Static language links need a visitor journey

The bilingual guide generator from [#100](https://github.com/jonathan-products/limo-ui/pull/100)
has [static output checks](../tests/seo.test.mjs) for reciprocal canonical and
hreflang links, sitemap membership and Chinese demo hrefs. These string checks
alone do not prove that every guide-to-app route preserves the selected locale.
The separate SEO work owns the known static-to-SPA link correction and must add
a browser journey for both locales; do not claim this is already covered by the
static test or that Search Console submission means indexing.

## Preserve work and evidence across transitions

Case work such as [#92](https://github.com/jonathan-products/limo-ui/pull/92)
and [#104](https://github.com/jonathan-products/limo-ui/pull/104) makes state
retention an acceptance requirement: stopping, navigating, changing language or
rolling back should not erase unrelated completed output, user drafts or the
original task context. These are covered behaviors, not a claim that each one
was a historical production failure. Exercise the actual journey and check both
what changed and what must remain:

- [Stack AI](../site/cases/stack-ai/stack-ai.spec.ts): stop after completed
  outputs and ensure later steps do not advance.
- [ChatGPT](../site/cases/chatgpt/chatgpt.spec.ts): switch mid-stream without
  detaching the stopped reply and tool evidence from their conversation; switch
  language while keeping the selected conversation, draft and code.
- [Cursor](../site/cases/cursor/cursor.spec.ts): stop with manual text intact
  and reject a stale patch; keep both decisions and the header visible in a
  compact translated review.
- [Notion](../site/cases/notion/notion.spec.ts): keep threads with their blocks,
  protect drafts and restore checkpoints. [Case shell](../e2e/case-shell.spec.ts)
  checks that returning to the directory restores keyboard position.

## Separate transport failure from write outcome

In the cloud work around [#90](https://github.com/jonathan-products/limo-ui/pull/90)
and [#91](https://github.com/jonathan-products/limo-ui/pull/91), a 503 left a
write outcome uncertain and the browser download encountered a policy 403.
Follow the read-back and bounded-retry procedure in
[maintenance](maintenance.md#ambiguous-writes-and-network-policy); a denied
download is not a passed Playwright run. Record the browser and version used.

## Separate port conflicts from missed animation observations

[Pages run 51392934030](https://github.com/jonathan-products/limo-ui/actions/runs/51392934030)
reported a case-server bind failure on port 54924, and independently a
PixelReveal intermediate-frame assertion timed out. The process occupying the
port and the reason for the missed sample were not identified. In the local
Linux diagnostic environment 54924 is inside its 32768–60999 ephemeral range;
this is a possible collision mechanism, not proof of the CI occupant.
[The case-port preflight](../scripts/check-ci-ports.mjs) checks actual runner
range and attempts a non-destructive bind; [its tests](../tests/ci-ports.test.mjs)
exercise invalid, duplicate, ephemeral and occupied ports. Its probes are not
reservations and cannot eliminate later bind races.

[PixelReveal's browser regression](../e2e/pixel-reveal.spec.ts) records real
canvas pixels after a callback paints a frame, rather than requiring a later
cross-process poll to land within that frame. Both images must still contain
between 1 and 24 matching sampled pixels during their respective transitions;
the final image, accessibility and stable geometry remain checked. A missed
short-lived frame is a plausible explanation for the timeout, not a confirmed
root cause. Verify with the Playwright-pinned browser and retain evidence.
The production Pages run at main `b50d002e` succeeded on attempt 2 after one
bounded rerun of failed jobs; retain attempt 1's failures in the record. This
production result is distinct from candidate CI and does not establish either
failure's unique cause; if the retry fails, return to diagnosis and repair.

## Remove the item that owns focus

In the [windowed transcript](../src/ai/ChatMessageList.tsx), jump into the
middle of 200 messages and remove the visible anchor. A stale measurement
once mounted the last page at the old offset, leaving a blank viewport and
focus on the document. [Delete the anchor](../tests/chat-message-list.test.tsx)
and check a surviving neighbor, actual visible content and focus. Try the
same transition with windowing disabled and with a translated reply.
For trees, [collapse a focused branch externally](../tests/grid-hierarchy.test.tsx).
Repeat from an unrelated control to catch accidental focus theft.

## Preserve the editor through a mode change

Enter an unsaved value before enabling tree mode or reordering. Changing a
wrapper once replaced the input and discarded its value. Assert node identity,
value and focus in [the grid](../tests/grid-hierarchy.test.tsx) and
[the contact list](../tests/repeating-order.test.tsx). Move a record to
the boundary with a step button. When that button becomes disabled, Escape
must still cancel the preview and restore the original handle.

The opposite failure is also possible. A retained, inert settings page
with a required input blocked submission even after returning to the
parent. Test both native validity and the exact keys in
[the outer form](../tests/navigation-stack.test.tsx). Reopen the page to
verify that the active control participates again.

## Test the longest value beside the smallest action

A long filename pushed the composer beyond a 224 px container and hid
Remove and Send. The first short sample passed. [Try a long filename
beside a pasted note](../e2e/composer-clips.spec.ts) and measure the host
and both action targets. Lower the accepted type set after a paste. Keep
the rejected file removable and [block sending](../tests/composer-clips.test.tsx)
until the host or user corrects it. Check a supplementary Unicode character
at the paste threshold to keep the count and the behavior consistent.

## Test direction in both production outputs

The development preview moved in the correct direction. After CSS
minification the same Chinese page used language matching for `:dir(rtl)`.
The settings page travelled right even when its host declared RTL, and
a checked switch moved its thumb outside the track. Preserve native direction
matching in [the build](../vite.config.ts). [Measure the travel sign](../e2e/navigation-stack.spec.ts)
in the built gallery and [reverse a nested direction](../e2e/offline-direction.spec.ts)
in the offline file. Keep the language constant. Measure the thumb and the
back arrow, including the return to LTR. Consumers who minify the package
CSS should keep `:dir()` intact too.

## Measure the label inside a fixed selection column

At 320 px the Airtable case reserved 46 px for a checkbox. Two 4 px
gutters and a 1 px border left 37 px for a 44 px label. The input fit,
but the label crossed the cell edge. The custom touch checkbox also hid
the native mixed state. [Tap beside the next cell in both directions](../site/cases/airtable/airtable.spec.ts).
Measure the label against the cell, verify the adjacent record stays
closed and check both the native mixed state and its visible mark.

## Measure the space left to read after enlarging an action

The larger Send target passed the composer checks. At 320 × 740 in the
v0 case, two lines of suggested actions left the first reply 2 px below
the top edge, inside a fade. [Open the conversation and measure the
reply](../site/cases/v0/v0.spec.ts) along with every action. Keep the
targets at least 44 px tall and drop decorative arrows before wrapping
the short suggestions. Scroll up, switch views and return to check that
manual reading still takes priority over following new content.

## Measure row travel in the moving list

Adding a contact changes the height of a centered preview. The list can
move upward while its second row moves into the first slot. Comparing
screen positions from different frames incorrectly reported overshoot.
[Measure both slots together](../e2e/repeating-order.spec.ts) relative
to the list. Check both endpoints and a strict intermediate position,
then scroll with the animation paused. The list must move on screen while
the row stays at the same relative position. Interrupt with Escape and
verify the original order, value and focus before committing another move.
