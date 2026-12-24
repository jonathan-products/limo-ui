# Switchyard · Order routing

An independent n8n-inspired execution inspector. [Execution history](https://docs.n8n.io/workflows/executions/single-workflow-executions/),
[debugging](https://docs.n8n.io/workflows/executions/debug/) and
[pinned data](https://docs.n8n.io/data/data-pinning/) inform the workflow.
The public [n8n project](https://github.com/n8n-io/n8n) supplies no code or artwork.
The order IDs, events, UTC clock, latencies and delivery receipts are simulated.
All changes live in this tab's mounted workspace. Reload to reset. There are no
external requests, webhooks, queue services or credentials in the case.

Filter execution history by ID and status, then choose oldest first. Resize across 900 px and open **Executions** to resume with the same filters and order.

## Reproduce a failed delivery

1. Open **Cases → n8n**. In EX-1042, select the seventh input. Validation blocks
   the batch because SO-7207 has no `address.postalCode`. The Output tab is
   empty. **View source item** shows its original `shipping.zip` of `94107`.
2. **Debug in editor** pins a read-only snapshot. **Execute step** tests only
   the selected mapping. The old mapping validates 11 of 12. Unpin to try a
   different sample, or use **Pin recorded input** to restore the snapshot.
   Changing either invalidates the test. **Use shipping.zip**, execute again
   and **Save as v4**. Trials never enqueue orders.
3. **Retry** with the original v3 to reproduce the failure. Retry with saved
   v4 to send nine orders to Standard and three to Priority. Inspect each leaf
   in Output. **Run again** shows 12 skipped duplicates and zero new inserts.
   The simulation commits unique order IDs only after both branches finish.
4. **Test trigger** offers the same 12 orders, four standard orders and an
   empty event. Check an empty branch, stop a run, or inspect another execution
   while it runs. A stale timer cannot advance a newer job.

## Interaction review

- Each node is a button. Focus and selection remain separate. Follow solid
  links to the last attempted step. Dashed links lead to unexecuted steps.
  Fit restores the full graph. Zoom changes only the graph's scroll area.
- Tab to the grid, use arrow keys to move between cells and Enter or Space
  to inspect a record. On narrow screens switch between Items and Details.
  Inspecting a source or locating an error moves focus to the new step.
- Escape dismisses dialogs. The editor keeps drafts by execution ID.
  Localized labels use the shared site locale. JSON, order IDs and field paths
  retain their fixture spelling. Switching language preserves the selected run.
- The Limo dialog and segmented controls handle size and selection transitions.
  Reduced motion leaves the event clock and data unchanged.

## Focused verification

Run from the repository root. The browser suite uses the integrated Cases route.
Use `SWITCHYARD_PORT` to target an already running local site.

```sh
npm run typecheck
npm run coverage -- --config site/cases/n8n/vitest.config.ts
npm run e2e -- --config site/cases/n8n/playwright.config.ts
```
