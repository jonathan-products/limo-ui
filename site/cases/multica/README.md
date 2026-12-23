# Tandem · Multica-inspired team workspace

Export `MulticaCase` from `./MulticaCase`. The component imports `multica.css`. Load the Limo stylesheet once in the host. Open `/site/cases/multica/preview.html` on a local Vite server to try the standalone version. The preview follows the system theme. Append `#zh-CN` for Chinese or `#en` for English. Changing the hash rerenders the same case instance. The site provides the shared language context. In a standalone host, pass the same locale to `LimoLocaleProvider` and `MulticaCase`. Both default to English when omitted.

The dictionaries in `words.ts` and `teamWords.ts` localize labels, sample briefs and acceptance criteria. Project IDs, agent names and entered titles stay stable. Test switching language with a draft open, a paused task, a selected actor and an expanded plan. Both languages share one RunTrace per attempt. Its localized labels and bilingual search keywords keep the query and selected stage stable when switching languages. Both languages use the same AgentNetwork, AITask and DiffViewer. Switching language keeps agent selection and expanded steps. RunDetails localizes each recorded plan before comparison. Both review views use Segmented, SearchField and Collapsible with a controlled request selection.

The shared board and the distinction between agents, bound runtimes and individual runs draw on [Multica's public workspace](https://multica.ai/) and [agent documentation](https://github.com/multica-ai/multica/blob/main/apps/docs/content/docs/agents.mdx). Tandem, its pixel art, assignments and acceptance plans are fictional. All work is an in-memory simulation. Reload to reset. There is no inference, repository access, external execution or persisted user data.

## Try a team handoff

1. On Dispatch, drag TD-214 to Mica, or focus its Assign control and type M. With one job already running, the new plan waits. Pause the active job to release that slot.
2. Hand the new work to Echo. Connect lab-03 from the issue or the runtime list. The older waiting job starts first. Disconnect and reconnect to check that work resumes at the same checkpoint. Manual pauses survive a reconnect.
3. Open Agents to follow the handoff and inspect either attempt in Run log. TD-207 starts with a missing report fixture. Retry creates a fresh attempt while keeping the failure available.
4. Open TD-208 and compare the acceptance plan. Reject & redo queues a revision with recovery checks. Each stage takes ten simulated seconds. Next stage advances just this run. Approve the revision from the issue or Reviews. The approved issue leaves Dispatch and remains in the log.
5. Search for an absent ID or filter by project and agent. Clear filters restores the full board. When working in one agent lane, moving a card follows it into the receiving lane.

## Interaction review

- KanbanBoard exposes native assignment pickers alongside drag and drop. The short action label shares its hit area with the picker. After a move, check the focus ring on the destination card.
- AppShell contains one fixed workspace with its own scroll area. Open a Drawer during a run and reverse with Escape before it settles. The moved ticket receives focus, or the board heading after approval. Reduced motion removes travel while retaining the same state and keyboard paths.
- AITask and RunTrace present one run at a time. Changing attempts resets the span filter. Inspect the previous handoff and reopen the current issue. The previous attempt cannot approve or pause the new one.
- AgentNetwork uses recorded handoffs. The review queue and the issue inspector use the same reducer and DiffViewer snapshots. At 320 px verify wrapped lines and reach both decisions by touch.

## Verification

```sh
npm run typecheck
npm run coverage -- --config site/cases/multica/vitest.config.ts
MULTICA_INTEGRATED=1 npx playwright test -c site/cases/multica/playwright.config.ts
```

Set `MULTICA_PORT` to an unused localhost port. CI enters through the collection with `MULTICA_INTEGRATED=1`. The site language switch preserves the active filter. One test also changes the preview hash while a modal is open because the toolbar is then inert. Omit `MULTICA_INTEGRATED` to run all tests through the preview. Add `MULTICA_PREVIEW=1` only to reuse your own server on that port.

The Source drawer needs `MulticaCase.tsx`, `Board.tsx`, `Inspector.tsx`, `RunDetails.tsx`, `Team.tsx`, `dispatch.ts`, `words.ts`, `teamWords.ts`, `team.css` and `multica.css`. Catalog references are KanbanBoard, AgentNetwork, Segmented, Collapsible, AITask, RunTrace, DiffViewer, AppShell, Drawer, Dialog, Button, EmptyState, SearchField, Select, Field and Input. AdaptiveHeight and useRowSelection are shared utilities.
