# Patchwork

Patchwork is an independent GitHub / Codex-inspired review workspace. The store, people, issues and files are fictional. Every task has its own in-memory working tree. No login, repository checkout, executable code, model or service is involved. Refreshing the page clears the session.

## Try a review

- Open **Preserve zero in cart totals** (#142). The first run has already prepared a patch. In **Working tree**, the original sale-price fallback still discards zero. **Changes** compares that original file with the proposed fix.
- Select a row or focus the diff, use ↑ and ↓, then press Enter. A note stores the revision, path, line number, side and exact text. Escape returns to the diff. Use **Comments** to resolve or reopen a note. Notes are local records. The simulator does not interpret their content.
- Choose **Review & apply** and **Reject**. No file changes. **Revise patch** prepares a different implementation and adds a second edge case. Rejecting it again offers a recheck of that same revision.
- **Approve** replaces both in-memory files and verifies that their contents match the approved snapshots. These are simulated checks. No TypeScript fixture is executed. Compare **Working tree** with **Changes** after approval. Inspect events and durations in **Run history**. **Reset task** restores just this task after confirmation.
- Start **Trim coupon codes** (#139). Pause midway, switch tasks and resume. The first check after approval simulates a missing fixture. **Retry tests** reloads it without applying the patch again.
- At phone width, open **Workspace** for tasks and files. Switch between **Agent** and **Files**. Tapping a line opens the same review form as the keyboard. The footer tracks the keyboard row independently of the pointer. Check results appear above the issue on phones.

## Integration

Import `CodexCase` from `./cases/codex`. Give the host a definite height and load Limo styles and the Geist fonts. The site owns theme and navigation. Include `CodexCase.tsx`, `Agent.tsx`, `Review.tsx`, `model.ts`, `codex.css` and `review.css` in the Source drawer. There is no new public component.

Patchwork uses FileTree, DiffViewer, ToolApproval, RunTrace, AdaptiveHeight, Button, Dialog, Drawer, SearchField, Segmented and Textarea. FileTree’s onItemActivate reopens the current file even when the selected ID stays the same. The case reads the rendered diff's two number cells and code to anchor notes. Color highlighting uses browser text ranges where supported. Plain code remains selectable without highlighting. Fixtures have one contiguous changed block per file.

## Interaction review

| Trigger                    | Anchor                           | Expected result                                                                                                            |
| -------------------------- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Collapse or reverse a file | File title                       | Its expanded state changes immediately. The following file follows the current height. Reduced motion skips interpolation. |
| Add or dismiss a line note | Selected diff row                | Focus returns to the code and arrow navigation continues from the same row.                                                |
| Switch tasks during a run  | Selected task and current reader | Running tasks keep independent timers. Their results do not move another task's focus.                                     |
| Finish a run or retry      | Focused primary action           | Keyboard focus follows the replacement action if the old one had focus.                                                    |
| Open a file on a phone     | Task drawer                      | Selecting the active file again also closes the drawer and reveals its panel.                                              |

## Run locally

From the repository root, run `npm run dev -- --host 127.0.0.1 --port 57572 --strictPort`. Open [the standalone preview](http://127.0.0.1:57572/site/cases/codex/preview.html) or [the registered case](http://127.0.0.1:57572/#/cases/codex) after site integration.

```sh
npm run typecheck
npm run coverage -- --config site/cases/codex/vitest.config.ts
PATCHWORK_ISOLATED=1 npm run e2e -- --config site/cases/codex/playwright.config.ts
npm run e2e -- --config site/cases/codex/playwright.config.ts
```

The last command launches the workspace from the Cases collection after registration. Browser tests start their own server on port 57572. Stop the preview first or set `PATCHWORK_PORT` to an existing local server's port.

Interaction references include the [Codex review pane](https://developers.openai.com/codex/app/review/) and [GitHub pull request reviews](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/reviewing-proposed-changes-in-a-pull-request).
