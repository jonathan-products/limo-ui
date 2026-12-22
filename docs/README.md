# Limo UI

A React component library in design review. Explore the [six design samples](design-review.md) and [phased inventory](roadmap.md). The examples are working prototypes and their APIs may change.

See the [maintenance guide](maintenance.md) for PR checks, Issue triage and daily reviews.

## Run locally

Use Node.js 24 with npm. From the project root run `npm ci` and `npm run dev`. Start in Playground. Choose Compare to run three notification panels together. Try the other samples through the component dropdown. Customize changes the palette, shape, spacing, motion and elevation independently. The Tokens page exports the corresponding CSS.

Use `npm run build` to produce the ESM package in `dist`, the static site in `site-dist` and a self-contained `site-dist/Limo-UI.html` that can be opened without a server. No credentials are needed.

## Website

Every push to `main` runs the [Pages workflow](../.github/workflows/pages.yml). It waits for [verification](../.github/workflows/pr-ci.yml), builds the site with `npm run build:site` and deploys only `site-dist/` to [limoui.com](https://limoui.com/). GitHub Pages manages the custom domain and TLS certificate. Cloudflare hosts DNS with proxying disabled.

After installing Playwright Chromium, run `LIMO_TEST_LIVE=1 npm run e2e` to check the public playground, asset loading, [installation guide](https://limoui.com/#/docs) and [Select demo](https://limoui.com/#/components/Select).

## Product cases

Open **Cases** from the home page, the library sidebar or mobile navigation. Search for “examples” with ⌘K or Ctrl+K. The local route is [#/cases](http://127.0.0.1:5188/#/cases). Cards marked **In progress** link only to related component examples. Unknown and unavailable case URLs return to this list. The case roadmap ranks proposals by component reuse and the new task each workflow enables.

| Folder under `site/cases/` | Named export | Route after review |
| --- | --- | --- |
| `linear/` | `LinearCase` | `#/cases/linear` |
| `stack-ai/` | `StackAICase` | `#/cases/stack-ai` |
| `chatgpt/` | `ChatGPTCase` | `#/cases/chatgpt` |

Each folder exports a React view with no required props through its own index. Keep data, state and scoped CSS in the folder. The shell owns the main landmark, theme, back link and Source drawer. Fill the available parent below the toolbar and allow content to scroll. Keep shortcuts inside the active workflow. Use original artwork, fictional data and local responses. No accounts, paid models or external services are needed.

Import reusable controls from `@limo-ui/react`. Document and test any new control separately in the component gallery. Coordinate shared exports, styles, gallery entries and generated roadmap changes through the integration branch.

After reviewing the workflow, register the named view in [registry.ts](../site/cases/registry.ts) under `implementations`. List its actual component catalog IDs in `components` and include each reviewed source file in `files` with its relative path and Vite `?raw` text, entry first. Use explicit local imports so the source matches the running version offline. Registration enables the card, deep link and search result together. Test a direct reload, the main task, Source, Escape, a component link and browser Back.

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
