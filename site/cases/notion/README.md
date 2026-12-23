# Fieldnotes · Notion-inspired team documentation

Seabird Studio is preparing an audio walk. A producer wants the first ferry horn to finish before narration begins. Edit the shared brief, connect the recording task, review the revised direction and resolve the discussion. The studio, people, recordings, dialogue and cover illustration are fictional and original.

## Try the workflow

1. **Edit the brief.** Focus a block, select text to reveal bold, italic and underline, or use the dotted menu to insert a block, change its type or move it. Alt + ↑ / ↓ moves the current block. Ctrl/Cmd + Enter inserts below. The handle is a menu, with explicit movement commands. It doesn't support dragging.
2. **Review the wording.** Choose AI rewrite on the highlighted route paragraph. Inspect removed and added text, reject to keep the original or accept a plain-text replacement. Editing while a preview is open invalidates the earlier suggestion. Refresh it before accepting. Try an empty paragraph or more than 600 UTF-16 units to see and recover from a validation error.
3. **Coordinate work.** Link one task to a block and pick its owner. Check it off in the page, switch to another page, then jump back from Linked tasks. Click the owner to edit or unlink. Open a block's comment button, write a reply and post with Ctrl/Cmd + Enter. Resolve it, reopen it or move between threads. The quote button returns to the block.
4. **Recover a draft.** Save a version from the history menu. Edit the page and restore the saved version. Undo returns to the draft. Redo reapplies the restore. Ctrl/Cmd + Z and Ctrl/Cmd + Shift + Z work in the document. Search by page title, clear a miss and switch languages while editing.

Each of the three fixed wiki pages has an independent in-memory snapshot, one saved checkpoint and up to 80 undo steps. Consecutive text inputs in a focus session form one step. Comments and tasks follow stable block IDs. Unsent comment drafts are separate from document history. Fixture copy follows the site language. User text and accepted replacements keep the language in which they were written. Closing the case or reloading resets the session. There is no account, persistence, networked collaboration, external model or API. AI suggestions use localized sample edits and simple text rules for other input. No real information should be entered.

## Integration handoff

The default component reads the existing site locale provider. It also accepts the optional locale supplied by CaseWorkspace. NotionCase.tsx imports its own CSS. No library exports or global CSS are needed.

```ts
{
  id: "notion",
  group: "data",
  name: "Notion",
  category: "Team documentation",
  categoryZh: "团队文档",
  summary: "Edit a team brief, assign tasks and resolve comments in context.",
  summaryZh: "编辑团队简报，关联任务并就地解决评论。",
}
```

Move the Notion item from the roadmap to the live directory during integration. Use the original harbor scene and waves motif for its tile. Add explicit source patterns and an entry to the shared registry during integration.

```ts
"./notion/{NotionCase,BlockEditor,Discussion,Cover}.tsx",
"./notion/{model,words}.ts",
"./notion/notion.css",

notion: {
  loadView: async () => (await import("./notion/NotionCase")).NotionCase,
  files: files("notion", "NotionCase.tsx"),
  components: [
    "RichTextEditor", "CommentThread", "SuggestedEditReview", "TreeView",
    "Checkbox", "Input", "Button", "Textarea", "DropdownMenu", "Dialog",
    "Drawer", "Select", "SearchField",
  ],
},
```

The [editor](./BlockEditor.tsx) uses Limo RichTextEditor, SuggestedEditReview and its built-in DiffViewer, Checkbox, DropdownMenu, Dialog, Input and Select. The [thread](./Discussion.tsx) uses CommentThread with a controlled Textarea for per-block drafts. The [workspace](./NotionCase.tsx) uses TreeView, SearchField and Drawer. Button and AdaptiveHeight are used throughout. Keep tests and preview files out of the source panel.

## Verification

Run from the repository root with dependencies and Chromium installed.

```sh
npm run typecheck
node_modules/.bin/vitest run --config site/cases/notion/vitest.config.ts --maxWorkers=1 --coverage
node_modules/.bin/playwright test -c site/cases/notion/playwright.config.ts --workers=1
npm run dev -- --host 127.0.0.1 --port 46871 --strictPort
```

Open [English](http://127.0.0.1:46871/site/cases/notion/preview.html?lang=en) or [简体中文](http://127.0.0.1:46871/site/cases/notion/preview.html?lang=zh-CN). The standalone preview follows the system theme. Once registered, use Cases → Notion. To check an already running integrated preview, prepend `NOTION_PREVIEW=1 NOTION_PORT=46872 NOTION_INTEGRATED=1` to the Playwright command, adjusting the port to match. This also exercises the localized source link in a separate tab and a neighboring case.

### Visual and interaction checks

- At 1440 × 900, compare the initial highlighted paragraph, its quote and two comments. Review a suggestion, interrupt expansion, then confirm that focus returns to the block. Check both themes in both languages.
- At 1024 and 768, verify that each hidden pane has a drawer entry. Escape restores focus and widening then narrowing must keep a closed drawer closed.
- At 390 × 844 and 320 × 740, compare the original two line-number columns with the refined prose-only diff. Keep addition and removal markers, legible comment text and the task source excerpt. Verify no extra outer scroll from the screen-reader labels.
- Keep the header and current page in place during edits. Only the document and its side panes scroll. AdaptiveHeight follows the natural height of block edits and reviews. Reduced motion skips interpolation. Keyboard focus and current-block highlighting must remain distinguishable, including in forced colors.

Official interaction references include [Notion blocks](https://www.notion.com/help/what-is-a-block), [editing](https://www.notion.com/help/writing-and-editing-basics), [comment threads](https://www.notion.com/help/comments-mentions-and-reminders) and [AI editing](https://www.notion.com/help/notion-ai-faqs). This is an independent local example.
