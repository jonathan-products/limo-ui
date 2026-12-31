# Limo UI

A React component library in design review. Explore the [six design samples](design-review.md) and [phased inventory](roadmap.md). The examples are working prototypes and their APIs may change.

Contributor harness: [AGENTS.md](../AGENTS.md), [DESIGN.md](../DESIGN.md) and [MOTIONS.md](../MOTIONS.md). See the [maintenance guide](maintenance.md) for PR checks, Issue triage and daily reviews.

## Run locally

Use Node.js 24 with npm. From the project root run `npm ci` and `npm run dev`. Start in Playground. Choose Compare to run three notification panels together. Try the other samples through the component dropdown. Customize changes the palette, shape, spacing, motion and elevation independently. The Tokens page exports the corresponding CSS.

Use `npm run build` to produce the ESM package in `dist`, the static site in `site-dist` and a self-contained `site-dist/Limo-UI.html` that can be opened without a server. No credentials are needed.

## Website

Every push to `main` runs the [Pages workflow](../.github/workflows/pages.yml). It waits for [verification](../.github/workflows/pr-ci.yml), builds the site with `npm run build:site` and deploys only `site-dist/` to [limoui.com](https://limoui.com/). GitHub Pages manages the custom domain and TLS certificate. Cloudflare hosts DNS with proxying disabled.

After installing Playwright Chromium, run `LIMO_TEST_LIVE=1 npm run e2e` to check the public playground, asset loading, [installation guide](https://limoui.com/#/docs) and [Select demo](https://limoui.com/#/components/Select).

## Product cases

Open **Cases** from the home page, library sidebar or mobile navigation. Search for “examples” with ⌘K or Ctrl+K. Choose a workspace, then open **Source** to inspect its React, data and CSS files or open a component reference in a new tab while keeping the workspace open. The file picker gets focus first. Toggle **Wrap lines** or use **Copy code** for the full file. On narrow screens, **Expand** gives the component links more space. Escape returns to Source. Reopening the drawer restores the selected file, wrapping choice and scroll position for each file. Leaving or reloading the workspace page resets the simulation. The desktop and mobile views use the same fictional data. They need no accounts, network services or model keys.

Scroll **Featured cases** to launch any of the 27 examples. Use Tab or focus the gallery and press Page Down to reach later projects. Choose **View all cases** for the directory. Filter by group, then search by product, task or component. For example, choose **Agents & engineering** and enter “Run Trace” to find Codex, Multica and Orca with direct links to Run Trace. Escape clears the query. **Reset filters** clears an empty result and puts focus back in the search field. Return from a case or component with Browser Back to resume at the same link.

The four groups cover **Creation & productivity** (Tide, ChatGPT, v0, Calendly, Figma, Gamma, ElevenLabs, Granola and Raycast), **Data & collaboration** (Linear, PostHog, Airtable, Notion and Slack), **AI workflows** (Stack AI, Perplexity, Langfuse, n8n, Dify and OpenRouter) and **Agents & engineering** (Codex, Multica, Orca, OpenCode, Cursor, Supabase and Sentry). These are original, product-inspired examples with local simulations. Research uses a fixed set of records. Dashboard edits change validated settings. Code review updates an in-memory file tree and simulates checks.

| Example and guide | Named export | Local route | Try this |
| --- | --- | --- | --- |
| [Linear · Relay](../site/cases/linear/README.md) | `LinearCase` | [#/cases/linear](http://127.0.0.1:5188/#/cases/linear) | Filter and sort issues, run a command on a row, then select, assign and undo a batch. |
| [Tide · Motion poster](../site/cases/tide/README.md) | `TideCase` | [#/cases/tide](http://127.0.0.1:5188/#/cases/tide) | Send a prompt, pick a texture and change the wave height in the live poster. |
| [Stack AI · Feedback digest](../site/cases/stack-ai/README.md) | `StackAICase` | [#/cases/stack-ai](http://127.0.0.1:5188/#/cases/stack-ai) | Wire a node, test a single step, retry a timeout, then stop and restart a full run. |
| [ChatGPT · Folio](../site/cases/chatgpt/README.md) | `ChatGPTCase` | [#/cases/chatgpt](http://127.0.0.1:5188/#/cases/chatgpt) | Import local swatches, inspect the tool notes and compare the preview with CSS or JSON. |
| [Perplexity · Quarry](../site/cases/perplexity/README.md) | `PerplexityCase` | [#/cases/perplexity](http://127.0.0.1:5188/#/cases/perplexity) | Compare monthly costs per seat and for the whole team. Inspect a table citation, switch threads and return to the original claim. |
| [v0 · Northstar](../site/cases/v0/README.md) | `V0Case` | [#/cases/v0](http://127.0.0.1:5188/#/cases/v0) | Request violet bars, compare versions, restore an earlier one and edit design.json. Download a CSV for the displayed period. |
| [Codex · Patchwork](../site/cases/codex/README.md) | `CodexCase` | [#/cases/codex](http://127.0.0.1:5188/#/cases/codex) | Add a line comment, reject the patch and compare the original files. Revise, approve and inspect the local working tree. |
| [Multica · Tandem](../site/cases/multica/README.md) | `MulticaCase` | [#/cases/multica](http://127.0.0.1:5188/#/cases/multica) | Reassign a ticket, reconnect an offline worker and review a handoff before approval. |
| [Orca · Harbor](../site/cases/orca/README.md) | `OrcaCase` | [#/cases/orca](http://127.0.0.1:5188/#/cases/orca) | Run a check in one worktree, switch tasks, inspect a diff and recover from a disconnect. |
| [Langfuse · Lumen](../site/cases/langfuse/README.md) | `LangfuseCase` | [#/cases/langfuse](http://127.0.0.1:5188/#/cases/langfuse) | Compare latency and cost outliers, inspect a failed lookup and rate a response. |
| [OpenCode · Switchback](../site/cases/opencode/README.md) | `OpenCodeCase` | [#/cases/opencode](http://127.0.0.1:5188/#/cases/opencode) | Fork a plan, approve a patch and compare how two models break a tie. |
| [Cursor · Parcel](../site/cases/cursor/README.md) | `CursorCase` | [#/cases/cursor](http://127.0.0.1:5188/#/cases/cursor) | Select a function, edit it inline, review each change and test weekend delivery dates. |
| [n8n · Switchyard](../site/cases/n8n/README.md) | `N8nCase` | [#/cases/n8n](http://127.0.0.1:5188/#/cases/n8n) | Debug a failed order, map the shipping ZIP field, save v4 and retry the recorded batch. |
| [Dify · Pagefold](../site/cases/dify/README.md) | `DifyCase` | [#/cases/dify](http://127.0.0.1:5188/#/cases/dify) | Inspect a match, compare scores across runs, repair a failed document and rebuild its index. |
| [OpenRouter · Boreal](../site/cases/openrouter/README.md) | `OpenRouterCase` | [#/cases/openrouter](http://127.0.0.1:5188/#/cases/openrouter) | Test a rate limit, route to a backup model and check the simulated charge on the receipt. |
| [Supabase · Grove](../site/cases/supabase/README.md) | `SupabaseCase` | [#/cases/supabase](http://127.0.0.1:5188/#/cases/supabase) | Edit a row, preview access as a guest and run a local SELECT before and after undo. |
| [Sentry · Faultline](../site/cases/sentry/README.md) | `SentryCase` | [#/cases/sentry](http://127.0.0.1:5188/#/cases/sentry) | Inspect a stack frame, compare releases and reproduce an error after resolving it. |
| [PostHog · Inlet](../site/cases/posthog/README.md) | `PostHogCase` | [#/cases/posthog](http://127.0.0.1:5188/#/cases/posthog) | Follow a conversion drop to its event history and check how many creators returned. |
| [Airtable · Atlas](../site/cases/airtable/README.md) | `AirtableCase` | [#/cases/airtable](http://127.0.0.1:5188/#/cases/airtable) | Edit an assignment, move it on the board and undo the move from the grid. |
| [Notion · Fieldnotes](../site/cases/notion/README.md) | `NotionCase` | [#/cases/notion](http://127.0.0.1:5188/#/cases/notion) | Edit a brief, review suggested wording and resolve a discussion on the original block. |
| [Slack · Canopy](../site/cases/slack/README.md) | `SlackCase` | [#/cases/slack](http://127.0.0.1:5188/#/cases/slack) | Review a cover, retry a reply and follow a summary item to its source. |
| [Calendly · Meridian](../site/cases/calendly/README.md) | `CalendlyCase` | [#/cases/calendly](http://127.0.0.1:5188/#/cases/calendly) | Check times across zones, hold a slot and resolve a conflict when restoring a booking. |
| [Figma · Switchline](../site/cases/figma/README.md) | `FigmaCase` | [#/cases/figma](http://127.0.0.1:5188/#/cases/figma) | Inspect a layer, pin feedback and compare the revised design. |
| [Gamma · Prism](../site/cases/gamma/README.md) | `GammaCase` | [#/cases/gamma](http://127.0.0.1:5188/#/cases/gamma) | Generate slides from an outline, revise a card and restore an earlier version. |
| [ElevenLabs · Sonora](../site/cases/elevenlabs/README.md) | `ElevenLabsCase` | [#/cases/elevenlabs](http://127.0.0.1:5188/#/cases/elevenlabs) | Compare locally synthesized takes, trim a clip and export a WAV. |
| [Granola · Daymark](../site/cases/granola/README.md) | `GranolaCase` | [#/cases/granola](http://127.0.0.1:5188/#/cases/granola) | Follow a decision to the transcript, correct its source and assign a task. |
| [Raycast · Glint](../site/cases/raycast/README.md) | `RaycastCase` | [#/cases/raycast](http://127.0.0.1:5188/#/cases/raycast) | Find a command, resolve a shortcut conflict and preview task edits. |

Atlas uses [Inline Edit](../site/examples/InlineEdit.tsx) with a controlled title. Before the first keystroke, the input follows updates to `value`, including a changed translation. Once edited, the draft stays intact even when empty. Confirming an unchanged title leaves the undo history alone.

On the site, ⌘K or Ctrl+K finds workspaces. Inside Relay it opens issue commands and inside Folio it searches conversations. In Switchback it opens session commands. In the Parcel editor it starts an inline edit. In Glint search it opens actions for the selected command. The shortcut leaves the workflow editor and Source drawer alone. Escape closes a dialog and returns focus to the trigger. The Cases link returns to the launch card.

The Source drawer links each example to the controls it uses. Try [Command Palette](https://limoui.com/#/components/CommandPalette) and [Checkbox](https://limoui.com/#/components/Checkbox) for Relay, [Workflow Surface](https://limoui.com/#/components/WorkflowSurface) and [Run Trace](https://limoui.com/#/components/RunTrace) for Feedback digest, and [Tool Call Inspector](https://limoui.com/#/components/ToolCallInspector) and [Code Block](https://limoui.com/#/components/CodeBlock) for Folio. These workspaces use existing public APIs. The simulation and fictional data stay in the site.

Pagefold uses [Knowledge Base Browser](../site/examples/KnowledgeBaseBrowser.tsx) with `includeMetadataInName`. This optional boolean adds the visible description and collection label to the accessible name of each document button. The default name is the title alone. Search and selection still use the same document objects.

Quarry connects [Inline Citation](https://limoui.com/#/components/InlineCitation) with [Source List](https://limoui.com/#/components/SourceList). Northstar pairs [Chat Composer](https://limoui.com/#/components/ChatComposer) with [Artifact Panel](https://limoui.com/#/components/ArtifactPanel) and [Artifact Version History](https://limoui.com/#/components/ArtifactVersionHistory). Patchwork combines [Diff Viewer](https://limoui.com/#/components/DiffViewer) and [Tool Approval](https://limoui.com/#/components/ToolApproval).

[File Tree](../site/examples/FileTree.tsx) exposes `onItemActivate?: (id: string) => void`. Each click, tap or keyboard activation calls it, even when that item is already selected. Use `onSelectedChange` to track a changed selection and its path. Patchwork uses activation to reopen the current file from its mobile drawer. Disclosure controls expand and collapse folders independently.

### Registering a workspace

The [site language control](i18n.md) updates Home, the directory, all 27 workspaces and the Source drawer in place. Try [Lumen in Chinese](http://127.0.0.1:5188/?lang=zh-CN#/cases/langfuse). The shell passes the same locale to the view and the library provider. Use both in standalone bilingual previews. Omit both for English. Keep `categoryZh` and `summaryZh` next to each English project description. Directory search indexes both languages so a language change keeps the same results. Use an optional `nameZh` for works with an official Chinese title such as Tide (潮汐). Keep product names, component IDs, code and user input intact. See the [label overrides](../site/cases/langfuse/README.md#reusable-label-overrides) for RunTrace, TraceFlameGraph, FilterBuilder, CodeBlock and charts. Use optional `TraceSpan.keywords` for stable search aliases across locales.

Each case has a named view with no required props. The shell owns the main landmark, theme, back link and Source drawer. Use the available height under the toolbar and keep keyboard shortcuts inside the active view. Cancel timers and pending work on unmount.

1. Add a reviewed [project](../site/cases/projects.ts) and its [implementation](../site/cases/registry.ts) together. Include a lightweight illustration and remove the matching [proposal](../site/cases/roadmap.ts). The folder name becomes the ID in `#/cases/<id>`. Keep proposals on the roadmap until their views run. Unknown URLs return to the collection.
2. Give `loadView` a literal dynamic import of the entry module and return its named export. The view imports its own scoped CSS. Home and Cases load no workspace views. If the import fails, the toolbar stays usable and **Reload page** retries the current URL.
3. List the entry, local modules and CSS in the source allowlist. Exclude fixtures, browser harnesses, tests and credentials. The first file is the view. List the catalog IDs of the Limo controls it imports, with the two most useful references first. Source loads raw text separately. The offline build embeds the same files and views.
4. Test direct navigation and the home page entry, including return focus. Run both the production preview and the standalone suite. Capture a real control before taking screenshots. Check CSS order on touch screens and in the single-file build.

### Reusing the editing components

Open [Workflow Surface](../site/examples/WorkflowSurface.tsx) in Components or select **Playground → Compare → Workflow Surface**. Each preset has independent edits. The existing [Workflow Canvas](../site/examples/WorkflowCanvas.tsx) uses percentage positions and a built-in connection picker. Use `WorkflowSurface` for custom node cards, pixel coordinates and application-controlled selection.

- Pass `nodes` with stable IDs, accessible labels, optional non-interactive `content` and unscaled top-left coordinates. Each axis has an 18 CSS pixel minimum inset for ports and focus outlines. Pass `edges` as `{ from, to }` pairs. Use `nodeSize` for shared dimensions, `orientation` for port placement and a scrolling parent for overflow.
- Keep `selectedId` and `sourceId` in the parent. Respond to `onSelect`, `onNodeMove` and `onSourceChange`. Validate destinations in `onConnect`. Clear the source after accepting a link or keep it active to explain a rejected connection. Input and output flags control port visibility. Dragging, arrow keys and Escape work without a workflow engine.
- `AdaptiveHeight` measures its children and animates the outer height. Use `className` on the shell or `contentClassName` on the measured box. The [inspector](../site/cases/stack-ai/Inspector.tsx) uses this for changing settings and results.
- `useRowSelection(listRef, selector, selectedId, rows)` positions one decorative marker behind the matching row. Use a positioned parent and stable row IDs. Keep focus and selection on the real controls as in the [issue list](../site/cases/linear/IssueList.tsx). Import both helpers and the stylesheet through the package entry points.

### Case roadmap

All 20 planned additions are available alongside the original six cases and Tide. The [case roadmap](../site/cases/roadmap.ts) is empty. Future proposals only appear in the directory when they match the active filters. They can link to components but cannot launch a workspace.

See the [verification commands](maintenance.md#verification) for the production preview, single-file build and all 27 case browser suites.

## Try the local package

Run `npm pack` in this project. In a React app, install the resulting tarball with `npm install /path/to/limo-ui-react-0.1.0.tgz`. No registry release is assumed. The peer range targets React 18.2 and 19.

```tsx
"use client"

import { Button, Dialog } from "@limo-ui/react"
import "@limo-ui/react/styles.css"

export default function Welcome() {
  return (
    <Dialog title="Welcome" trigger={<Button>Open dialog</Button>}>
      Your first Limo UI component.
    </Dialog>
  )
}
```

Load the stylesheet once. Add `data-limo-theme="dark"` to the HTML element to theme portaled content. Override `--limo-*` properties after the stylesheet. The default font stack follows Geist and system fonts. The site bundles Geist separately.

## Development

- Run `npm test` for unit and integration tests or `npm run coverage` for library coverage with 80% minimum thresholds.
- Install Chromium with `npx playwright install chromium`. Run `npm run e2e` to build and test an isolated production preview on port 4173. Use `LIMO_TEST_PORT` to change that port.
- Run `npm run check:dev` to verify the development module graph on port 5188 or set `LIMO_PORT` for a different port. If file changes do not appear in a virtualized workspace, restart with `CHOKIDAR_USEPOLLING=1 npm run dev`.
- Run `npm run check:package` to inspect the tarball and test server rendering in clean React 18.2 and 19 apps. Run `npm run docs:images` to regenerate the light and dark README screenshots from the offline build.
- The gallery renders each module in `site/examples` and reads the same file for its code view. Register a prototype in `site/catalog.ts`. Run `npm run roadmap` after editing the inventory.
- Keep API keys and permission checks on the server. Examples use in-memory chat, permissions and task data. File selection sends nothing. Validate all submitted files and fields in the receiving application.

## Credits

Component code uses the MIT license. Built with [Base UI](https://base-ui.com/), [DayPicker](https://daypicker.dev/), [Lucide](https://lucide.dev/) and [clsx](https://github.com/lukeed/clsx). The playground uses [Motion](https://motion.dev/) and [Geist](https://vercel.com/font).

The demonstration photos remain under the [Unsplash License](https://unsplash.com/license). The lake is [Luca Bravo’s boathouse](https://unsplash.com/photos/zAjdgNXsMeg). The sample member portraits are [portrait one](https://images.unsplash.com/photo-1494790108377-be9c29b29330), [portrait two](https://images.unsplash.com/photo-1500648767791-00dcc994a43e) and [portrait three](https://images.unsplash.com/photo-1534528741775-53994a69daeb). Names and addresses are fictional. No endorsement is implied. The photos are excluded from the npm package.
