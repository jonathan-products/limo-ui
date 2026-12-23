# Harbor · parallel worktrees

`OrcaCase` is an original [Orca-inspired](https://orca.dev/) example for the Cases
gallery. The [public product overview](https://github.com/stablyai/orca) informed
the isolated worktrees and the chat, terminal and review workflow.

All data and software agents are fictional. The browser simulates a local Mac
and Cloud 01. No Git operations, processes, network services, credentials,
production models or billed APIs are involved. Reloading resets the session.
A shared one-second simulation clock advances each online running task by one
step per tick. CPU figures illustrate activity on a simulated core.

## Walkthrough

1. Open Cases → Orca. Switch **Base / Patch** in the bike preview. Change the
   passenger count and bike option, then open the source and test diffs.
2. Choose **Run again**, then **Parallel** on a wide workspace. Resume
   `fix/route-2`. Pause just one of the agents. Disconnect the remote runtime
   and reconnect. Only interrupted remote work should restart.
3. Open **New task**, choose one of the three tickets, a model and a runtime.
   Enable the simulated failure. A fresh branch gets a separate draft, file
   selection, console transcript and preview. Wait for the failed check, retry
   and inspect **Trace**. The earlier failed check stays in the timeline.
4. Ask about changes, progress or checks in Chat. Questions are limited to
   500 characters. With focus inside the main session, Ctrl / Cmd + Shift + J
   changes the view and focuses the corresponding input. The terminal accepts
   only `status`, `files`, `check` (last result) and `help`. Text is never
   interpreted as a shell command. See [CommandTerminal](terminal.md).
5. Drag dividers or use arrows, Shift + arrows, Home and End. Use the split
   button for simultaneous chat and terminal. Use **Agent monitor** to inspect
   another branch. Drag the floating header to the right edge, or dock with
   the header button. Escape closes a focused floating monitor.
6. Narrow layouts use a worktree drawer and **Session / Review**. File links
   open the matching diff. Back returns focus to the active session tab.
   Reduced motion preserves the same task clock and removes visual travel.

## Verification

From the repository root, once the host has registered `#/cases/orca`, run

```sh
npm run typecheck
npm run coverage -- --config site/cases/orca/vitest.config.ts --maxWorkers=1
npm run e2e -- --config=site/cases/orca/playwright.config.ts
```

The site loads the twelve local source files from its explicit registry. Set
`ORCA_PORT` to override the local port. Set `ORCA_LOCAL_HOST=1` only when a
local integrated site is already running there. Browser tests enter through
Home → Cases and include simulated touch at 320, 390 and 768 pixels.

## Language

Pass `<OrcaCase locale="zh-CN" />` or use the English default. Change the prop
in place without using it as a React key. Switching language preserves running
work, selected branches, drafts, files, samples, the paired terminal and prior
event timing. Reports store both localized messages at the moment of the event.
Commands, branch IDs, file text and user input stay literal. Search accepts
both languages so an existing query remains usable.

The site owns the language preference. Browser tests use the case toolbar
to change language by default. Set `ORCA_LOCALE_ISOLATED=1` to run the
language tests against the local preview instead. The test-only
`locale.html` uses the same component in a single React root and exercises the
prop independently of the site. Vite serves this fixture locally. Keep it
outside the site registry and production entry points. The source drawer needs
`copy.ts`, `runtimeCopy.ts` and `ticketCopy.ts` in addition to the runtime,
views and styles.

RunTrace uses localized status, count, filter, timing and detail labels.
Bilingual search keywords keep the same query and selected step visible when
switching languages, including the result of each earlier attempt.

The site and standalone preview each supply one `LimoLocaleProvider` with
the same locale as the case. This translates DiffViewer column names,
AgentNetwork details and statuses, and AIChat speaker and submission labels.
