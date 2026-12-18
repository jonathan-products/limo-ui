# Verified lessons

Read the cases relevant to the change. Each entry needs a trigger, an observable
failure, a repeatable check and a source. A daily report may propose a change to
this file. Review the diff before accepting it.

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
