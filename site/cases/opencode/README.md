# Switchback · OpenCode-inspired coding sessions

Parcel Studio is a fictional shop. Two products score 98 but change order when the server reverses its input. The simulator only handles this sorting task, using fixed, local TypeScript fixtures. Prompts are saved as text. The chosen model determines the patch. No file access, shell execution, inference, credentials, persistence or network service is involved. Reload resets the workspace.

## Try the workflow

- **Fork the plan with Swift** (`从规划分叉并试用 Swift`) creates an independent session through the first Plan turn. Send the prepared draft and review the patch. Approve once, stop during the test, visit the parent and resume the child. Swift protects the input but fails the tie-break. Retry with Atlas and approve its SKU fix. Compare against the live parent or original file.
- **Offline model trial** (`离线模型试用`) retains its draft. Switch from Nova to Atlas and disable Edit. Send, enable the blocked tool and reject the edit. Undo restores the previous file and prompt. Redo restores the later snapshot. A new run clears redo.
- **New session** (`新建会话`) starts in read-only Plan mode. Search for a session by title, model or status. Navigate the tree with arrows and activate with Enter. In the workspace, use Ctrl/⌘ K or send `/` to see commands. Shift+Enter inserts a line break. Escape closes the current overlay.

Public references include the [OpenCode project](https://github.com/anomalyco/opencode), [session controls](https://opencode.ai/docs/cli/tui/), [key bindings](https://opencode.ai/docs/cli/keybinds/), [models](https://opencode.ai/docs/models/) and [permissions](https://opencode.ai/docs/permissions/). This is an original interaction study. Swift, Atlas and Nova are fictional model profiles. Local branching, comparison, checkpoints and test timing belong to this demo.

## Integration

Import `OpenCodeCase` from `./opencode/OpenCodeCase`. The entry loads `opencode.css` and reads the shared site locale, with an optional `locale` override as in the other cases. Use the shared LocaleProvider so stock controls stay synchronized. Keep the component mounted across language changes. No new library export is required.

| Field             | Value                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| id / name / group | opencode / OpenCode / engineering                                                                                               |
| category          | Multi-model coding                                                                                                              |
| categoryZh        | 多模型编程会话                                                                                                                  |
| summary           | Fork a session, compare model edits and resume after tool approval.                                                             |
| summaryZh         | 从历史会话分叉，对比模型改动，批准工具调用后继续执行。                                                                          |
| Source            | OpenCodeCase.tsx, Panels.tsx, Transcript.tsx, session.ts, copy.ts, opencode.css                                                 |
| Components        | TreeView, ModelPicker, ToolSelector, ToolApproval, DiffViewer, CommandPalette, Drawer, SearchField, Segmented, Textarea, Button |

The shell also uses AdaptiveHeight. Keep test, preview, barrel and config files out of the source drawer. Retire the OpenCode roadmap proposal when registering the case.

## Verification

```sh
npm run typecheck
npx vitest run --config site/cases/opencode/vitest.config.ts --maxWorkers=1 --coverage
npx playwright test -c site/cases/opencode/playwright.config.ts --workers=1
```

The standalone entry is `/site/cases/opencode/preview.html?lang=zh-CN`. To test through the registered Cases page set `OPENCODE_INTEGRATED=1`. To reuse an isolated server set `OPENCODE_PREVIEW=1` and `OPENCODE_PORT` to its port.

### Design review

The tree separates selected, expanded and keyboard-active rows. A filtered search temporarily reveals ancestors. Fork from an earlier answer and verify that later work stays behind. In a long conversation the tail follows a new tool step unless the reader scrolls up. At 320 px the input, pending decision and resume action must remain reachable by touch. Reverse the side drawer during entry, verify a single focusable surface and return focus with Escape. In reduced motion the same content appears immediately. Changing language, theme or width must retain the draft, active step and pending permission ID.
