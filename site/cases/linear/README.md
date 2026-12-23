# Relay · Linear-inspired issue workspace

Relay uses fictional people, projects and issues. It stores edits, comments and per-issue comment drafts in React state until the case unmounts. It makes no application API calls.

## Integration

Import `{ LinearCase }` from `./cases/linear/LinearCase` from a site entry. The module imports `./linear.css`. Load the existing `@limo-ui/react/styles.css` once in the host, and apply `data-limo-theme` to the document element so portaled menus and dialogs match the page. Set `--linear-case-height` on the host when embedding below navigation. It defaults to the full dynamic viewport with a 320px minimum.

Open `#/cases/linear` to try the integrated workspace. The case uses AppShell, SearchField, Select, Popover, Dialog, AssigneePicker, ActivityTimeline and other existing controls. AdaptiveHeight and useRowSelection are imported from the public package entry point.

## Walkthrough

- Pick a project or personal view. Search matches issue ID, title, description, project or assignee. Filter by status, priority and assignee together, then sort by status, priority, last update or creation order.
- Open an issue, change its properties and add a comment. Each change adds a timestamped event. When an edit removes the issue from the current list, the detail stays open. Close it to return to the search field.
- Choose New issue to create a task. The form starts in the active project when applicable. Creation clears filters and switches views only when the new task would otherwise be hidden.
- With focus inside the workspace, use `/` to search and `C` to create. Arrow keys move focus between rows. Enter opens details. Escape dismisses the active overlay or returns from details to the row. In a comment, use Control or Command plus Enter to post. Text fields keep ordinary typing and native composition.

## Design review

A single selection background follows each navigation or issue choice. Focus and hit areas stay on the underlying buttons. Reversing selection redirects the marker immediately. The shell has fixed, independently scrolling panes. The detail heading anchors reading while the activity section grows. Narrow layouts replace the sidebar with a view selector and switch between list and detail. Reduced motion settles the marker and geometry immediately.

## Isolated verification

Run from the repository root. The preview uses the system color scheme. Open `/site/cases/linear/preview.html` on the Vite development server. The standalone browser suite starts a private server by default. Set `LINEAR_CASE_PORT` to choose a free port or `LINEAR_CASE_PREVIEW=1` to use your own running preview on that port.

```sh
npm test -- tests/linear-case.test.tsx
npm run coverage -- tests/linear-case.test.tsx --coverage.include='site/cases/linear/{LinearCase,IssueDetail,IssueFields,IssueList,issues}.{ts,tsx}' --coverage.reportsDirectory=coverage/linear
npm run e2e -- --config site/cases/linear/playwright.config.ts
```

Screenshots are written to `test-results/linear/`. The site's shared routing and production build entry are managed separately.
