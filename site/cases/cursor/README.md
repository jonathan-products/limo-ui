# Parcel · AI code editor

An original Cursor-inspired workspace. Its scope follows the public [context
guide](https://prod.cursor.com/blog/agent-best-practices) and [classic inline
editing workflow](https://cursor.com/changelog/0-50). All project files,
messages and shipments are fictional. The sample operates in memory and resets
on reload. There is no repository access, model, upload or shell. Selecting Run
checks evaluates known sample signatures against deterministic calendar math.
Unrecognized edits are marked as custom code and never executed.

## Try it

1. From Cases choose Cursor. Click the Friday failure to select the offending
   loop, then select the estimate function and pin it. Remove calendar.ts,
   ask why Friday leads to Sunday and follow the missing-context action.
   Type `@cal`, Arrow Down and Enter to attach a file. Inspect a sent reference.
2. Use Select function → Inline edit (Cmd/Ctrl+K inside the editor), then
   suggest skipping weekends. Accept the loop and reject the optional rename.
   Reset either decision to revisit it. Stop cancels an outstanding request.
   Hand-editing while an edit is pending prevents stale application.
3. Run checks, add edge tests, accept the test change and run again. The
   March 31 delivery exposes a March 2 result. Jump from the failure to
   calendar.ts, apply the month correction and confirm all three checks pass.
   Compare previous runs. Inspect a checkpoint before restoring its files.
   Message history and prior check results survive a restore.

## Integration

Register `CursorCase` from `./cursor/CursorCase` under `cursor` in engineering.
Use the normal CaseWorkspace locale prop and site provider. Never key the
workspace by locale. Include only the following files in the source drawer.

- `./cursor/{CursorCase,Editor,Assistant,Review}.tsx`
- `./cursor/{session,model,copy}.ts`
- `./cursor/{parcel,assistant,review}.css`

Components include CodeEditor, FileTree, SuggestedEditReview, DiffViewer,
Mentions, ContextMeter, ResizablePanels, SearchField, Popover, Dialog, Drawer,
Button and Input. The public CodeEditor name prop exposes the native textarea
via form.elements for selecting a range and restoring its scroll position.

## Verification

Run from repository root after registration. Set PARCEL_LOCAL_HOST=1 to use an
existing local site on PARCEL_PORT (default 57662).

```sh
npm run typecheck
npm run coverage -- --config site/cases/cursor/vitest.config.ts --maxWorkers=1
npm run e2e -- --config=site/cases/cursor/playwright.config.ts --workers=1
```

At 320 × 720, 390 × 844 and 480 × 844, open the weekend patch through both
Inline edit and the Agent prompt. Check both languages. The first diff and
both decision buttons should fit in the review pane. Use Next change twice.
The source link takes focus and only the review pane scrolls. The toolbar,
editor selection and Next change control stay visible.
Inspect the active selection and line numbers while scrolling. A file
reference moves focus immediately to its source. Escape returns from the
inline form. On compact screens switch between Code and Agent, and verify
the same selection, prompt and edits survive a locale change. Reduced motion
retains focus and result timing. Verify forced colors with the native editor.
