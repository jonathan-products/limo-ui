# Prism · Gamma-inspired presentation editor

A fictional public observatory is preparing an illustrated guide to five open nights. Edit the guide or generate a new deck from a structured outline. Prism is an independent, in-memory case with original SVG artwork. It uses no Gamma assets, SDK, uploaded files, user data, external models or paid services.

The interaction references were Gamma’s public guides to [creating a presentation](https://help.gamma.app/en/articles/7838093-how-do-i-create-a-new-presentation-document-or-webpage-in-gamma), [editing cards](https://help.gamma.app/en/articles/11016385-where-do-i-start-when-adding-content-in-gamma), [rewriting content](https://help.gamma.app/en/articles/8033284-how-do-i-edit-my-content-with-ai) and [presenting](https://help.gamma.app/en/articles/8032935-what-s-the-best-way-to-present-my-gamma).

## Integration handoff

Register in Creation & productivity, provide directory artwork and move Gamma out of the roadmap. The case exports `GammaCase({ locale? })` with the shared site locale as its default. Keep the site’s existing language and theme controls. No public API, dependency or shared style change is required.

```ts
const project = {
  id: "gamma",
  group: "creation",
  name: "Gamma",
  category: "Presentation editor",
  categoryZh: "演示文稿编辑",
  summary: "Turn an outline into illustrated cards, refine the story and present it.",
  summaryZh: "将提纲生成插画卡片，调整叙事并全屏演示。",
}
const implementation = {
  loadView: async () => (await import("./gamma/GammaCase")).GammaCase,
  files: files("gamma", "GammaCase.tsx"),
  components: [
    "SortableList",
    "RichTextEditor",
    "ArtifactVersionHistory",
    "ArtifactPanel",
    "AgentActivityIndicator",
    "Progress",
    "Segmented",
    "Textarea",
    "Checkbox",
    "Input",
    "Button",
    "Dialog",
  ],
}
const sourcePatterns = [
  "./gamma/{GammaCase,Canvas,Tools,Generate,Versions,Show,Observatory}.tsx",
  "./gamma/{deck,words}.ts",
  "./gamma/{prism,canvas,show,compact}.css",
]
```

## Try it

1. Open **Outline**. Replace the draft with the sample below. Select **Interrupt this run** and generate. Retry from the same draft. Until the last card is ready, stopping, dismissing or failing leaves the old deck intact.
2. Pick **Tide** and **Inset**. Change just one illustration. Edit a title and select part of the body for bold text. Speaker notes are edited separately and stay out of the presentation.
3. Drag the active thumbnail or use its reorder arrows. Try **Rewrite card** and compare the original with a local suggestion. Cancel, then apply a rewrite. Undo with Ctrl or Command + Z and redo by adding Shift. Open **Version history** to inspect transcripts and restore a whole revision.
4. Preview with the arrow keys. Present from the selected card, try Home, End and Space, then request fullscreen. A refusal keeps the presentation usable in the window. Closing the show restores focus to its opener and keeps the last slide selected.

```text
# Lantern trail
Meet at dusk. Bring a lantern.

# Night walk
Follow the ridge to see Saturn.
```

## Local model and limits

- One to twelve headings, each starting with `# ` at the beginning of a line, become cards with a required body. The generator flattens body whitespace and assigns layouts and original illustrations in a fixed cycle. It retains the palette and replaces the deck, including notes and formatting. Undo restores the previous deck.
- The editor allows 64 UTF-16 code units for the title and 210 for the body, with up to six explicit lines. The canvas fits the copy to the available area. Long passages may shrink considerably. Version history also offers a readable text view.
- Rewrites use sentence boundaries, shortening, bullet formatting or an invitation prefix. Applying one replaces that card’s body with plain text. It never changes other cards. Exact example title and body pairs can follow the selected language after generation. User text stays in its original language.
- All data lives in the mounted component. Reloading clears the session. Undo keeps up to 30 previous snapshots. Restoration creates a revision. A new edit after undo clears the redo branch. No deck export, persistence, model inference or network sync is included.

## Visual and interaction checks

| First pass                                                                                                | Revised behavior                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The 320 px show used a 16:9 strip with 7.36 px body text.                                                 | Preview and presentation switch to portrait composition on tall stages. The sample uses at least 14 px at 320 px. Landscape slides retain their geometry. |
| An interrupted run replaced the focused button. A canceled draft could supersede later edits.             | Focus moves to Stop, Retry or the draft. Drafts from prior revisions require a decision before generation.                                                |
| Initial history repeated the same thumbnail.                                                              | Current-only history uses one larger preview. Older revisions show paired previews and a change summary.                                                  |
| Illustrations were tied to card position on generation.                                                   | A five-image picker allows changing the current illustration while preserving the theme and other cards.                                                  |
| The English rewrite labels wrapped on narrow phones. Theme interpolation briefly reduced button contrast. | The control spans the dialog. Text and background switch together while focus and selection retain their own indicators.                                  |

The stage anchors the artwork as cards change. The thumbnail rail becomes a horizontal scroller on phones. SortableList handles order changes, Dialog handles opening and dismissal, and Segmented tracks the chosen rewrite style. Reduced motion removes slide fades and button transitions. Keyboard focus remains visible independently of the selected item.

Run from the repository root. Browser tests enter through the Cases directory after registration. For isolated verification a temporary Vite plugin supplies the directory entry, placeholder directory illustration and source registration in memory. Set `PRISM_LOCAL_HOST=1` for an already registered local server. `PRISM_PORT` defaults to 57723.

```sh
npm run typecheck
npm run coverage -- --config site/cases/gamma/vitest.config.ts --maxWorkers=1
npm run e2e -- --config=site/cases/gamma/playwright.config.ts --workers=1
```

The browser checks use Chromium with simulated touch, keyboard, locale changes, reduced motion, both themes, axe scans and five viewport widths. Physical-device and integrated release checks are separate.
