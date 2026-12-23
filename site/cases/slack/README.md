# Canopy · Slack-inspired team messaging

A fictional magazine team is checking its night train cover before the printer's deadline. Read the proofs in context, reply in the sample thread, catch up on missed decisions, and check the sources before completing a task. The art and portraits are original inline SVGs.

The interaction references were Slack's public [channel overview](https://slack.com/features/channels), [thread guide](https://slack.com/help/articles/115000769927-Use-threads-to-organize-discussions), [saved messages guide](https://slack.com/help/articles/360042650274-Save-messages-and-files-for-later) and [conversation summary guide](https://slack.com/help/articles/25076892548883-Guide-to-AI-features-in-Slack). Canopy is independent and uses no Slack SDK, branding assets, real workspaces or user data.

## Integration handoff

Register in Data & collaboration and remove Slack from the roadmap. Supply directory artwork at integration. The site already provides locale and theme. No new public API or dependencies.

```ts
const project = {
  id: "slack",
  group: "data",
  name: "Slack",
  category: "Team messaging",
  categoryZh: "团队消息",
  summary: "Review a night train cover, reply in a thread and turn decisions into editable tasks.",
  summaryZh: "在讨论串中审核夜车封面，将会话决策整理成可编辑的待办。",
}
const implementation = {
  loadView: async () => (await import("./slack/SlackCase")).SlackCase,
  files: files("slack", "SlackCase.tsx"),
  components: [
    "CollaborationStream",
    "MessageActions",
    "ChatComposer",
    "Avatar",
    "Popover",
    "CopyButton",
    "Textarea",
    "Checkbox",
    "Switch",
    "SearchField",
    "Input",
    "Button",
    "Dialog",
    "Drawer",
  ],
}
```

Use these entries in the existing raw source glob. The component also uses Limo's AdaptiveHeight for retry feedback and the shared useLocale hook.

```text
./slack/{SlackCase,Message,Sidebar,Recap,Composer,Artwork}.tsx
./slack/{model,fixtures,words}.ts
./slack/{canopy,stream}.css
```

## Try it

1. Open Cases → Slack. In #night-train, open the proof illustration or the three replies. Hover a post, tab to its controls or use the visible touch actions. React to Jo's reply, save it, then open Saved. Mark read explicitly or mark unread from a message. Only incoming channel posts count towards badges.
2. Leave a channel draft. In the thread, turn on Simulate offline, send a reply and type a newer draft. Switch channels, then reopen the failed draft through Drafts. Retry sends the original to that thread once. Discard keeps the new text. Shift + Enter inserts a line break.
3. Summarize the channel or thread. Edit a note, tick a task, open the author/time source and revisit the summary. On a wide screen, send another channel task with `[]` while the summary is open and refresh. Narrow screens switch panels and recalculate when reopened. Restoring an original line is explicit. Empty edits block copying until repaired.
4. Use Ctrl/⌘ + K to find “bleed”. Escape clears the query before closing. Open the sample link from the reply, e.g. `/?lang=zh-CN&slackMessage=red#/cases/slack`. The query selects the channel and message while retaining the site's exact hash. Invalid IDs show a dismissible error. The consumed ID is removed where history updates are permitted.

## Local boundaries

The page holds all changes in memory until unmount. The connection switch exercises a local failure branch. No messages are transmitted. A deterministic extract uses editorial annotations for fixtures and the submitted text for new messages. Leading `[]`, `[ ]`, `Todo:` and `待办：` mark tasks. Refresh merges by source ID within each scope and preserves edits and completion. There is no model call. The generated notes, drafts, changes and local posts remain private to the page. Only built-in messages can be linked across a reload. Local posts expose copy text instead. Clipboard writes require a deliberate copy action.

## Review and verification

| First pass                                                                           | Revised behavior                                                                                        |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| A 320 px feed stretched to 391 px. Native button fills obscured navigation.          | The artwork scales inside a shrinkable column. Scoped button styles retain the contrast of the sidebar. |
| A sent post increased the unread count.                                              | The badge counts inbound posts from the chosen boundary.                                                |
| Keyboard focus could disappear after closing a summary or selecting a search result. | The opener survives nested views. The selected source becomes the dialog return target through exit.    |
| A second draft obscured the offline recovery step.                                   | The blocked draft remains editable, with explicit recovery guidance and focus after retry.              |

The composer anchors each scrolling feed. Narrow layouts show one conversation pane at a time. Message actions stay operable on focus and touch. Reduced motion removes hover transitions and the shared overlays handle dismissal. The same UI state survives language and theme changes.

Run from the repository root. The browser suite requires the above Cases registration. For isolated verification, the development server applied registration and gallery placeholders in memory only. Set `CANOPY_LOCAL_HOST=1` to use an already mounted local server and optionally set `CANOPY_PORT` (default 57693).

```sh
npm run typecheck
npm run coverage -- --config site/cases/slack/vitest.config.ts --maxWorkers=1
npm run e2e -- --config=site/cases/slack/playwright.config.ts --workers=1
```

The scoped browser suite covers Chromium with simulated touch, keyboard, locale switching, long text, recovery, source inspection, reduced motion and accessibility scans. Physical-device and integrated release checks are separate.
