# Tide · 潮汐

Open **Home → Cases → Tide** or [open the Chinese workspace](https://limoui.com/?lang=zh-CN#/cases/tide).
The input starts with the film's sample. Send it unchanged for the original
poster (Glow with “Swell” or 流光 with “潮 汐”), or type a custom caption.
Switching languages updates the sample and preserves edited text verbatim.
Start over clears the choice and textures and restores the local sample at 28%. Local image attachments add a soft texture.
The browser keeps the files in memory. No inference, upload or video playback
is involved.

The original 18.5-second production used a scripted pointer and pre-rendered
frames. Each cut here waits for the visitor's input. The camera timings apply
to the transitions themselves. The user can take as long as needed to choose
a material or set a height.

| Film time | Action and visible result |
| --- | --- |
| 0–2.25 s | The orb settles above a beam-framed composer. Type during the sample and send with Enter or the arrow. |
| 2.25–5.95 s | The composer folds away. The thinking dots gather over three keyboard-accessible image choices. Submit the selected radio. |
| 5.95–8.25 s | The chosen swatch expands into the field. |
| 8.25–9.55 s | A sweep develops a snapshot of the live canvas. The title enters one letter at a time. |
| 9.55–13.15 s | Drag from 28% through 91%, 49% and 78%. The camera follows the waves while the thumb stays on its track. Pause, change the height or return to Material. |
| 13.15–14.87 s | Play finale expands the poster and removes its lettering. |
| 14.87–18.5 s | The sea gathers into the Limo mark. Escape returns to the editor. Start over restores the sample. |

The three compressed thumbnails come from the original production's ink,
light and film renders. The public `TidalField` adapts its traveling height
field, strands, highlights and spray to a 432 × 576 portrait canvas.
In the finale, `expanded` fits a sized container. Landscape views sample the
visible center of that same portrait at 648 × 648, 864 × 540 or 960 × 480.
The buffer is reused within each tier and never exceeds 466,560 pixels.
It targets 30 fps while visible. The film master was 1080 × 1440 at 60 fps.
The workspace omits the scripted cursor and foley. The host chooses when to
pause, while system reduced motion always keeps the canvas static between edits.

## Verification

Run these commands from the repository root. Set `TIDE_PORT` only when
attaching to an existing local server.

```sh
npm run coverage -- --config site/cases/tide/vitest.config.ts
npm run e2e -- --config site/cases/tide/playwright.config.ts --workers=1
LIMO_TEST_LIVE=0 LIMO_TEST_PORT=25179 npm run e2e -- e2e/tide.spec.ts
```

Run `LIMO_PREVIEW_URL=http://127.0.0.1:4173/ node scripts/verify-tide.mjs`
against a production preview after building. The script saves screenshots to
`playwright-report/tide-visual` or `LIMO_VISUAL_OUTPUT`, then opens the offline
build without networking and checks the selected material and slider.
The sweep screenshot waits for both exposed and unresolved pixels. Compare
it with the earlier mosaic. After replay, verify that submit is disabled,
then select a material again to check the initial height and caption.

The project job checks the public package, localized examples, production
navigation and offline workspace. Case workflows 2/3 checks the transition
and touch contracts. For visual acceptance also inspect the [review row](../../../docs/design-review.md#product-cases)
at 320, 390 and 1440 px, including dark mode and the Source drawer.
