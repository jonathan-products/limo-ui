# Folio

A ChatGPT-inspired color assistant built from Limo UI. The field notes, palettes, identity and threads are fictional. The simulator matches keywords in a prompt to local palettes and streams a short explanation. Unmatched prompts receive a sample palette. There is no model, network request, credential or persistent storage. Reloading restores the original conversations.

## Integration

Import `{ ChatGPTCase }` from `./cases/chatgpt/ChatGPTCase` in the site. It loads its own scoped stylesheet. The host provides `@limo-ui/react/styles.css`, the Geist fonts and the document's `data-limo-theme` for portaled controls. Set `--folio-height` on a parent to fit a shorter stage. The default is `100dvh`. No new library exports or global CSS imports are needed.

## Try the workspace

From the repository root run `npm run dev -- --host 127.0.0.1 --port 57327 --strictPort` and open [the preview](http://127.0.0.1:57327/site/cases/chatgpt/preview.html). The standalone page follows the initial system color scheme.

- Search titles, open a thread or choose **New chat**. On small screens use **Open conversations**. Escape clears a search or dismisses an overlay.
- Pick an idea or type a prompt. Suggestions append to the current draft. Choose CSS or JSON before sending. Enter sends and Shift+Enter inserts a line break.
- Open the tool summary to inspect the simulated lookup and token output. Stop keeps partial text. Changing chats cancels the active reply and preserves drafts and ratings. Regenerate replaces the last answer and alternates the two midtones.
- Open a field note, copy a swatch, code, answer or transcript, and rate an answer. Clipboard writes need a secure browser context such as localhost.

## Interaction review

| Trigger                  | Stable anchor                   | Expected behavior                                                                                                  |
| ------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Filter or select history | Search field and active row     | Results resize, the current row remains selected when restored and the composer receives focus on selection.       |
| Read during generation   | Focused log and scroll position | Home goes to the beginning. New output leaves a detached reader in place. Jump to latest returns focus to the log. |
| Wrap or shorten a draft  | Header and caret                | The composer adapts in both directions. A rapid reversal starts from the current height.                           |
| Inspect sources or calls | Opening control                 | Escape restores focus. The narrow drawer keeps navigation reachable by touch.                                      |
| Copy a swatch            | Palette and adjacent code       | Feedback appears outside the layout. A clipboard error leaves the underlying text available.                       |

Reduced motion uses Limo's immediate layout and focus behavior. It preserves the local streaming cadence and cancellation controls. Forced colors retain literal swatches and their text alternatives.

## Checks

Run from the repository root with the preview server stopped. The separate Playwright configuration starts Vite on port 57329. Override it with `FOLIO_PORT` if necessary.

```sh
npm run typecheck
npm run coverage -- tests/chatgpt-case.test.tsx --coverage.reportsDirectory=coverage/folio --coverage.include='site/cases/chatgpt/{ChatGPTCase,Reply,palettes,workspace}.{ts,tsx}'
npm run e2e -- --config site/cases/chatgpt/playwright.config.ts
```
