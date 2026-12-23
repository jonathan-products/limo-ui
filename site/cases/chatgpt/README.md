# Folio

A ChatGPT-inspired color assistant built from Limo UI. The field notes, palettes, identity and threads are fictional. The simulator matches keywords in a prompt to local palettes and streams a short explanation. Unmatched prompts receive a sample palette. There is no model, network request, credential or persistent storage. Reloading restores the original conversations.

## Integration

Import `{ ChatGPTCase }` from `./cases/chatgpt/ChatGPTCase` in the site. It loads its own scoped stylesheet. The host provides `@limo-ui/react/styles.css`, the Geist fonts and the document's `data-limo-theme` for portaled controls. Set `--folio-height` on a parent to fit a shorter stage. The default is `100dvh`. Open `#/cases/chatgpt` to try the integrated workspace.

## Try the workspace

From the repository root run `npm run dev -- --host 127.0.0.1 --port 57327 --strictPort` and open [the integrated workspace](http://127.0.0.1:57327/#/cases/chatgpt). The site toolbar switches themes and offers Source. The isolated preview remains available at `/site/cases/chatgpt/preview.html`.

- Choose **Search chats** or press Cmd/Ctrl+K to find a title, draft, message, file name, local note or hex value. Enter opens the first match. Escape dismisses search. On narrow screens start with **Open conversations**. The time groups are fictional. Sending a turn moves that chat to Today.
- Choose **+** to read a CSS, JSON or TXT file up to 32 KB on this device. Folio extracts the first five distinct six-digit hex colors. With five colors the roles follow the displayed order. With fewer, the first becomes the accent and the rest fill primary, soft and paper. Only the file name and extracted colors are kept in memory. No file code runs.
- Pick an idea or type a prompt. Suggestions append to the current draft. Choose CSS or JSON before sending. Enter sends and Shift+Enter inserts a line break.
- Open the tool summary to inspect the simulated lookup and token output. Stop keeps partial text. Changing chats cancels the active reply and preserves drafts and ratings. Regenerate replaces the last answer and alternates the two generated midtones. Imported colors stay fixed.
- Switch between **Preview** and **Code** to compare a journal cover with the actual color values. The composition stays constant across palettes. Open a field note, copy a swatch, code, answer or transcript, and rate an answer. Clipboard writes need a secure browser context such as localhost.

## Interaction review

| Trigger                  | Stable anchor                   | Expected behavior                                                                                                        |
| ------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Filter or select history | Search field and active row     | Results resize, the current row remains selected when restored and the composer receives focus on selection.             |
| Read during generation   | Focused log and scroll position | Home goes to the beginning. New output leaves a detached reader in place. Jump to latest returns focus to the log.       |
| Wrap or shorten a draft  | Header and caret                | The composer adapts in both directions. A rapid reversal starts from the current height.                                 |
| Inspect sources or calls | Opening control                 | Escape restores focus. The narrow drawer keeps navigation reachable by touch.                                            |
| Read tool activity       | Selected tool and focused field | Inputs and notes wrap. Tab reaches both fields. CSS and JSON preserve indentation and scroll inside the output.          |
| Switch threads           | Detached transcript             | Return to the stored scroll offset and the selected preview or code view. A late file read cannot update another thread. |
| Keyboard opens           | Visible composer                | Keep the send control above the visual viewport edge without intercepting pinch zoom.                                    |
| Switch result view       | Preview and Code buttons        | Content below the switch adapts to the new height. Reduced motion goes directly to the target.                           |
| Copy a swatch            | Palette and adjacent code       | Feedback appears outside the layout. A clipboard error leaves the underlying text available.                             |

Reduced motion uses Limo's immediate layout and focus behavior. It preserves the local streaming cadence and cancellation controls. Forced colors retain literal swatches and their text alternatives.

## Checks

Run from the repository root with the preview server stopped. The separate Playwright configuration starts Vite on port 57329. Override it with `FOLIO_PORT` if necessary.

```sh
npm run typecheck
npm run coverage -- tests/chatgpt-case.test.tsx --coverage.reportsDirectory=coverage/folio --coverage.include='site/cases/chatgpt/{ChatGPTCase,Reply,palettes,workspace}.{ts,tsx}'
npm run e2e -- --config site/cases/chatgpt/playwright.config.ts
```
