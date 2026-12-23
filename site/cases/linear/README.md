# Relay · Linear-inspired issue workspace

Relay uses fictional people, projects and issues. It stores edits, favorites, comments and per-issue comment drafts in React state until the case unmounts. Initial data and writes are synchronous. There are no application API calls or simulated loading delays.

## Integration

Import `{ LinearCase }` from `./cases/linear/LinearCase` from a site entry. The module imports `./linear.css` and `./relay-actions.css`. Load the existing `@limo-ui/react/styles.css` once in the host, and apply `data-limo-theme` to the document element so portaled menus and dialogs match the page. Set `--linear-case-height` on the host when embedding below navigation. It defaults to the full dynamic viewport with a 320px minimum.

Open `#/cases/linear` to try the integrated workspace. The case uses AppShell, CommandPalette, Checkbox, SearchField, Select, Popover, Dialog, AssigneePicker, ActivityTimeline and other existing controls. AdaptiveHeight and useRowSelection are imported from the public package entry point.

## Walkthrough

- Pick a project or personal view. Search matches issue ID, title, description, project or assignee. Filter by status, priority and assignee together, then sort by status, priority, last update or creation order.
- Open RLY-128, edit the title and description, check a step and add a comment. Each change adds a timestamped event. Mark done and reopen to resume the previous status. When an edit removes the issue from the current list, the detail stays open. Close it to return to the search field.
- Choose New issue or use the plus sign in a status group. The form takes defaults from the project, group and filters. Creation clears filters and switches views only when the new task would otherwise be hidden.
- In Unassigned, enter selection mode and select all matches. Assign the selection to yourself and undo from the empty list. Undo restores the original view, search, filters, order and checked issues. Focus returns to the first checked row in that order. The action is available until dismissed or another write occurs. Changing the search, view or filters clears the selection.

| Shortcut | Action |
| --- | --- |
| Command or Control + K | Find issues by ID, title or project, jump to a view, or act on the focused row, visible detail or batch |
| / or C | Search or create within the workspace |
| J / K or down / up | Focus the next or previous row, or step through open details |
| Enter / X on a row | Open details or toggle membership in the batch |
| E in details | Edit title and description |
| Command or Control + Enter in a comment | Post the comment |
| Command or Control + Z in a text field | Use the browser’s native text undo. The batch Undo button remains available. |
| Escape | Dismiss the current overlay, cancel selection or return from details |

## Design review

A single selection background follows each navigation or issue choice. Focus and hit areas stay on the underlying buttons. Reversing selection redirects the marker immediately. The shell has fixed, independently scrolling panes. The detail heading anchors reading while the activity section grows. Narrow layouts replace the sidebar with a view selector and switch between list and detail. Reduced motion settles the marker and geometry immediately.

Group headings stick within the list. Filter chips and the selection bar resize above it. Switching tasks keeps the active row in view. On compact screens the command menu omits issue actions until a row has focus or a detail is open. Canceling returns focus to the initiator. Editors, composition and unrelated overlays keep their own keyboard handling.

## Isolated verification

Run from the repository root. The browser suite exercises both `/#/cases/linear` and `/site/cases/linear/preview.html`. The isolated preview uses the system color scheme. The suite starts a private server by default. Set `LINEAR_CASE_PORT` to choose a free port or `LINEAR_CASE_PREVIEW=1` to use your own running preview on that port.

```sh
npm test -- tests/linear-case.test.tsx
npm run coverage -- tests/linear-case.test.tsx --coverage.include='site/cases/linear/{LinearCase,IssueDetail,IssueFields,IssueList,issues}.{ts,tsx}' --coverage.reportsDirectory=coverage/linear
npm run e2e -- --config site/cases/linear/playwright.config.ts
```

Screenshots are written to `test-results/linear/`. The site's shared routing and production build entry are managed separately.

## Language support

The case accepts optional `locale` (`en` or `zh-CN`); the integrated site passes
the selected language, and standalone previews default to English. The static
`locale.tsx` catalog owns the UI and seeded issue text. Issue IDs, workflow
values, user-provided text, and names are stable across language changes.
Seed content is rendered from the localized catalog only until a user edits it.
Changing language does not reset filters, drafts, comments, selection or batch
undo. Chinese search also accepts original English seed content. The integrated
locale regression in `linear.spec.ts` checks deep links, state retention and
responsive screenshots.
