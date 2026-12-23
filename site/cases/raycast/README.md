# Glint · Raycast-inspired launcher

Manage the opening night of a fictional gallery. Start in the search box. Preview the tasks in the opening brief, confirm them, check a task, then undo. Edit the note, insert a snippet and tidy the text. Deny and retry a sample pass. Use Actions to favorite an item, remove it from recent commands or assign a shortcut.

## Integration handoff

Proposed route `#/cases/raycast` in the existing creation group. The integration owner adds the gallery illustration and registers the following entry centrally, then retires the corresponding roadmap row.

```ts
{
  id: "raycast", group: "creation", name: "Raycast",
  category: "Command launcher", categoryZh: "命令启动器",
  summary: "Search commands, bind shortcuts and turn a brief into tasks.",
  summaryZh: "搜索命令、设置快捷键，将笔记转为任务。",
}

// Reviewed sources in the existing import.meta.glob
"./raycast/{RaycastCase,Launcher,Workbench,Landscape}.tsx",
"./raycast/{model,copy}.ts",
"./raycast/glint.css",

raycast: {
  loadView: async () => (await import("./raycast/RaycastCase")).RaycastCase,
  files: files("raycast", "RaycastCase.tsx"),
  components: ["CommandPalette", "KeyboardShortcut", "SearchField", "Button", "Checkbox", "Textarea"],
}
```

Supply the site's `locale` without remounting. The optional prop falls back to `useLocale()`. SearchField owns the persistent combobox. The transient Actions submenu uses CommandPalette and closes after selection. AdaptiveHeight handles local error transitions and has no separate catalog link. The illustration, layout and fictional content are original to this case. No shared exports or global styles are needed.

## Scope and interaction

- Arrow keys wrap. Home and End reveal the first and last option. Enter runs it. Ctrl/Command + K opens contextual actions. Escape dismisses the menu or page, or clears the query. Alt/Option + 1–9 shortcuts are scoped to the launcher input. Choose Assign shortcut in Actions, then type or tap a free digit and save. Select a conflicting number to see the current owner. Edit fields and site controls keep their native shortcuts.
- The AI shortcuts run deterministic text rules in memory. Extract parses TODO:, 待办： and unchecked Markdown tasks. Tidy normalizes spaces and removes repeated or blank lines. Select individual tasks in the preview. Confirm before writing. Skipped items are available on the next run. The original note is retained when extracting so switching languages cannot duplicate the same tasks.
- The task page can undo a task change. The launcher holds the last 20 workspace snapshots. Stars, shortcut bindings and recents are managed independently. Drafts survive language changes. Cancel discards an unsaved edit. Reload resets this session.
- The pass permission is a simulated session flag. No file indexing, native permissions, real clipboard, global keyboard listener, OS command, network service or external model is involved.
- Design checks include short viewports with wider type, RTL, visible keyboard focus, forced colors and reduced motion. The highlighted row follows selection within a fixed list. The active descendant and command state change immediately. With reduced motion the highlight jumps directly to its target.

Public references include the [search bar](https://manual.raycast.com/search-bar), [action panel](https://manual.raycast.com/action-panel) and [AI commands](https://manual.raycast.com/ai/ai-commands).

## Verification

```sh
npm run coverage -- --config site/cases/raycast/vitest.config.ts
npm run typecheck
npm run e2e -- --config site/cases/raycast/playwright.config.ts
```

Both scoped suites use one worker. The browser suite follows the real Cases card and checks the source viewer. Before registration, set `GLINT_PORT` to the loopback Vite preview port with this registration injected in memory. A standalone preview also mounts RaycastCase inside LocaleProvider.
