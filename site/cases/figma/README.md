# Switchline · Figma-inspired design review

Review a fictional cycling app before handoff. The map, elevation profile, ridge illustration, routes, readings, people and conversations are original fixtures. The apparent ride controls are design objects. Selecting Start ride inspects the button. It never starts a tracker.

## Entry and integration

`FigmaCase.tsx` imports `figma.css` and `canvas.css`. Mount the named export `FigmaCase` in a sized case workspace under the site LocaleProvider. The optional `locale` prop overrides `useLocale()` for isolated consumers. Changing between en and zh-CN keeps edits, selections and draft text. The light and dark tool surfaces surround the same artwork.

For the shared integration, replace the planned Figma entry with a case and a dedicated directory illustration. Add the following project, source globs and registry entry in their respective lists.

```ts
const project = {
  id: "figma",
  group: "creation",
  name: "Figma",
  category: "Design review",
  categoryZh: "设计审阅",
  summary: "Inspect layers, pin feedback and compare ride app revisions.",
  summaryZh: "检查图层、定位批注，对比骑行应用的设计版本。",
}

const sources = [
  "./figma/{FigmaCase,Artboards,Inspector,Artwork}.tsx",
  "./figma/{model,words}.ts",
  "./figma/{figma,canvas}.css",
]

const entry = {
  loadView: async () => (await import("./figma/FigmaCase")).FigmaCase,
  files: files("figma", "FigmaCase.tsx"),
  components: [
    "TreeView",
    "ColorPicker",
    "DockablePanel",
    "ContrastPreview",
    "CommentThread",
    "DiffViewer",
    "Segmented",
    "Drawer",
    "Slider",
    "Textarea",
    "Button",
  ],
}
```

Inspector composes the existing controls locally. AdaptiveHeight handles content changes inside the scrolling pane and layer list. The case needs no new package export. Exclude the preview and test harness from source display.

## Review exercise

1. Open Planning. Select a frame or child with the layer tree (arrows and Enter) or click a visible object. Switch to On the road for a frame with no conversations. Return to Route details and select Start ride.
2. Compare the archived V1 button with the editable V2 candidate. Inspect position and dimensions, try a different fill and radius and check text contrast. Copy the archived style onto the candidate or reset the layer to its initial V2 style. Geometry stays fixed.
3. With focus on the canvas, use V or Escape for select, H for pan, C for a pin, arrows to pan, + and − to zoom and 0 to fit the page. Select a point or press Enter on a focused layer to pin its center. Zoom is bounded at 20–250%. Fit the current frame to recover after a pan. Touch users can use the same toolbar, drag in hand mode and navigate one frame at a time.
4. Leave an unfinished comment, visit another page, then return to the target and open Comments to resume. Coordinates are relative to the selected object. Resolve or reopen a thread. Try approving with an open pin, then resolve it and approve. Requesting changes needs a nonblank note. A subsequent style edit returns the frame to review. Reopening a thread invalidates approval.
5. Float and dock the inspector on desktop. Below 960 CSS pixels of workspace width, open Layers and Inspector in separate drawers. Escape closes the drawer. Check focus returns to its opener, including after scrolling through feedback.

## Scope and checks

All edits and review decisions are held in memory per frame. Reload resets them. No remote files, model calls, accounts, real activity recording, multiplayer synchronization or general vector editing are involved. The case runs with local assets after the host loads.

```sh
npm run dev -- --host 127.0.0.1 --strictPort --port 46881
# http://127.0.0.1:46881/site/cases/figma/preview.html?lang=zh-CN
npm run typecheck
node_modules/.bin/vitest run --config site/cases/figma/vitest.config.ts --maxWorkers=1 --coverage
# Stop the dev server first, or set FIGMA_PREVIEW=1 to reuse it.
node_modules/.bin/playwright test -c site/cases/figma/playwright.config.ts --workers=1
# With an integrated site listening on 46882
FIGMA_PREVIEW=1 FIGMA_PORT=46882 FIGMA_INTEGRATED=1 node_modules/.bin/playwright test -c site/cases/figma/playwright.config.ts --workers=1
```

The integrated test opens `/?lang=zh-CN#/cases` for Chinese workflows and follows the Figma link. It also verifies a component reference in a new tab and checks Linear still opens. The isolated preview omits site navigation.

For visual regression compare the same frame at 320, 390, 768, 1024 and 1440 pixels. Check that the navigator clears frame captions and that tab labels and drawer dismissal remain visible with long feedback. Pin hit areas stay anchored during camera changes. Pan and zoom respond directly. Reverse a dock transition and check the latest mode takes effect immediately. Reduced motion retains selection and focus without decorative transitions. Forced colors preserve artwork swatches and use system highlights for interaction.

Official workflow references include [file navigation](https://help.figma.com/hc/en-us/articles/15297425105303-Explore-design-files), [layer inspection](https://help.figma.com/hc/en-us/articles/360039832014-Design-prototype-and-explore-layer-properties-in-the-right-sidebar), [comments](https://help.figma.com/hc/en-us/articles/360041068574-Add-comments-to-files) and [version history](https://help.figma.com/hc/en-us/articles/360038006754-View-a-file-s-version-history). The review rules belong to Switchline.
