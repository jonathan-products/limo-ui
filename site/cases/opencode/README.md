# Switchback · OpenCode-inspired coding sessions

Parcel Studio is a fictional shop. Two products score 98 but change order when the server reverses its input. The simulator uses fixed, local TypeScript fixtures. Prompts are saved as text. The chosen model determines the patch. No file access, shell execution, inference, credentials, persistence or network service is involved. Reload resets the workspace.

Parcel Studio 是虚构商店。两件商品同为 98 分，输入顺序改变时，搜索结果也会变化。本地模拟只处理这项排序任务。提示词作为文本保存，所选模型决定补丁。不会读取或写入设备文件、执行命令或调用模型。刷新页面恢复初始状态。

## Try the workflow · 操作路径

- **Fork the plan with Swift** creates an independent session through the first Plan turn. Send the prepared draft and review the patch. Approve once, stop during the test, visit the parent and resume the child. Swift protects the input but fails the tie-break. Retry with Atlas and approve its SKU fix. Compare against the live parent or original file.
- **从规划分叉并试用 Swift** 会建立独立会话，只沿用首轮规划。发送草稿并审阅补丁。批准后在测试期间停止，切换到父会话，再回到分叉继续。Swift 只保护原数组，同分排序仍会失败。用 Atlas 重试并批准 SKU 修复，再对比父会话或原始文件。
- **Offline model trial** retains its draft. Switch from Nova to Atlas and disable Edit. Send, enable the blocked tool and reject the edit. Undo restores the previous file and prompt. Redo restores the later snapshot. A new run clears redo.
- **离线模型试用** 保留已有草稿。将 Nova 换为 Atlas，关闭编辑工具并发送，启用被阻止的工具，再拒绝写入。撤销恢复之前的文件和提示词，重做恢复后续快照，重新发送会清除重做记录。
- **New session** starts in read-only Plan mode. Search for a session by title, model or status. Navigate the tree with arrows and activate with Enter. In the workspace, use Ctrl/⌘ K or send `/` to see commands. Shift+Enter inserts a line break. Escape closes the current overlay.
- **新建会话** 默认使用只读规划模式。可按标题、模型或状态查找会话，方向键导航，回车打开。在工作区按 Ctrl/⌘ K 或发送 `/` 查看命令，Shift+Enter 换行，Escape 关闭当前弹层。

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
