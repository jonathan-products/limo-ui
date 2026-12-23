# Daymark · Granola-inspired meeting notes

A fictional team is testing an accessible harbor walk. A route change affects two signs and a low-tide ramp inspection. Check who said what, correct the starting day and reassign a sign-printing task without losing the original notes.

The workflow draws on Granola's public [transcription guide](https://docs.granola.ai/help-center/taking-notes/transcription) and [meeting notepad overview](https://www.granola.ai/ai-note-taker). Daymark's illustrations, names, scripted meetings and summary rules are original. The simulation uses no audio device, meeting files, external model, calendar, backend, telemetry or paid API. The host loads its own theme, locale and assets. All case content is in memory. Reload or leave the case to reset it.

## Integration

`GranolaCase.tsx` imports `granola.css` and `paper.css`. Use the named `GranolaCase` export in a sized case workspace. It reads the shared `useLocale()` value and supports an optional `locale` override for isolated mounts. LimoLocaleProvider keeps built-in editor and overlay labels synchronized. Do not key the case by locale. Keep the user's drafts, rich text, corrections and assignments verbatim.

Open `#/cases/granola` in Creation & productivity. The [project](../projects.ts) supplies the card text and the [registry](../registry.ts) connects the workspace, source files and component links.

```ts
const project = {
  id: "granola",
  group: "creation",
  name: "Granola",
  category: "Meeting notes",
  categoryZh: "会议笔记",
  summary: "Trace decisions to a transcript and assign follow-up tasks.",
  summaryZh: "从转录中核对决议，分派并跟进会议行动项。",
}
const sourceGlobs = [
  "./granola/{GranolaCase,Transcript,Notebook,Library,Edit}.tsx",
  "./granola/{model,words}.ts",
  "./granola/{granola,paper}.css",
]
const entry = {
  loadView: async () => (await import("./granola/GranolaCase")).GranolaCase,
  files: files("granola", "GranolaCase.tsx"),
  components: ["LiveTranscript", "RichTextEditor", "Dialog", "Input", "Textarea", "Checkbox", "Button"],
}
```

The case wraps each LiveTranscript segment with a timestamp, edit controls and a stable meeting-local source index. AdaptiveHeight follows changes in the summary, search results and connection notice. No new package API or global styles are required. The preview, tests and test configurations stay out of source display.

## Try it

- **Pier 7 field review** starts paused with five of nine utterances and an existing summary. Open Privacy for the simulation details. Resume advances one line every three seconds. Timestamps refer to the scripted meeting. Next line advances one step. Simulate disconnect stops progress. Reconnect starts with the next line. Changing meetings pauses the previous one.
- **Compare notes and speech.** Select text in My notes to format it. Update summary extracts the first nonblank note line and the prepared highlights and tasks for visible segments. Select a timestamp such as 00:32. It highlights the matching statement and focuses its correction button. Escape closes a dialog first. Escape again or Back to source link returns focus to the citation.
- **Correct and verify.** Save a blank correction for a recoverable validation error. Change Friday to Saturday and regenerate. The generated row now quotes the correction exactly. Undo restores the original speech. A stale summary keeps the prior snapshot until updated. The script fixes speaker, timestamps and task classification. Arbitrary edits are never semantically reinterpreted.
- **Assign and finish.** Select the owner of the 01:16 item, edit the task or change only the owner, then mark it done. Editing the owner alone leaves the generated text translatable. Regeneration keeps manual text, completion and assignment. Reset task restores generated wording and default owner while preserving completion.
- **Night walk** starts empty. Start or step once to enable generation. **Audio guide script** opens as a completed meeting. Search the meeting titles, clear an empty result and return to Pier 7 to check state isolation.

## Checks

```sh
npm run dev -- --host 127.0.0.1 --strictPort --port 46981
# http://127.0.0.1:46981/site/cases/granola/preview.html?lang=zh-CN
npm run typecheck
node_modules/.bin/vitest run --config site/cases/granola/vitest.config.ts --maxWorkers=1 --coverage
# Stop the dev server first, or use GRANOLA_PREVIEW=1 to reuse it.
node_modules/.bin/playwright test -c site/cases/granola/playwright.config.ts --workers=1
# For an integrated site already running at port 46982
GRANOLA_PREVIEW=1 GRANOLA_PORT=46982 GRANOLA_INTEGRATED=1 node_modules/.bin/playwright test -c site/cases/granola/playwright.config.ts --workers=1
```

The integrated suite opens Cases, follows the Granola link, checks the source panel, opens the LiveTranscript reference separately and visits Linear. For visual QA compare 320×480, 390×844, 768×900, 1024×900 and 1440×900 in both languages and themes. Check the short 390×667 touch flow as well. The transport stays in view while notes and transcript scroll independently. Check the source button and the corresponding row together, especially after a long correction. Interrupt the connection notice with Reconnect and confirm that the final height returns to zero. Reduced motion must retain focus, state and the same transcript cadence.
