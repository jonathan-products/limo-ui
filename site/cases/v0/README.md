# Northstar UI builder

An original v0 / Lovable-inspired workspace for Limo UI. The named `V0Case`
export needs the document's Limo theme and package stylesheet. The case loads
`v0.css` and `dashboard.css` locally. The intended integrated route is
`#/cases/v0`. There is no remote session, model, key or arbitrary code execution.
All edits are in memory. The store, customers and September reports are fictional.

## Try a build

1. In **Chat**, send `Create a dashboard called "Coast" with teal bars and a recent orders table`.
   Use Enter to send and Shift+Enter for a new line. **Prompt tips** lists the supported edits.
   Chinese requests such as `改为紫色柱状图，显示最近 7 天` also work. The local parser
   applies recognized settings in mixed requests. Unknown or unchanged requests
   return a recoverable error. Prompts longer than 1,000 characters are rejected.
2. Stop generation, inspect another version, then continue. The job keeps its original
   base and phase. A completed build never replaces a different version that you are
   inspecting. A discarded or failed build creates no revision. During a build the
   last committed preview stays active. **Dismiss** keeps an unsent follow-up draft.
3. In **Preview**, change the reporting period, switch metrics, inspect dates by
   touch or arrow keys and toggle the previous period. **Export CSV** downloads
   the selected period. Filter recent orders by status. The mobile preview uses
   an actual 390 px layout when space permits. Escape exits the expanded workspace.
4. In **Code**, choose a file with the file tree or narrow-screen selector.
   `design.json` serializes the selected revision. **Edit design** accepts only
   the six typed settings and saves a new revision. The source viewer reads the
   exact bundled Dashboard, CSS and model files as text. Nothing typed is evaluated
   as JavaScript or HTML. Runtime filters do not rewrite the saved design.
5. In **History**, choose a revision and comparison base. Check the changed settings
   and explore the two dashboards independently. In narrow panes, switch between
   **Before** and **After** with a tap or arrow key. Each side keeps its filters. **Reset filters** restores their
   saved defaults. **Restore** appends a copy and preserves later history. Follow-up
   changes start from the selected revision, including restored ones.

## Interaction checks

ChatComposer owns Enter, IME composition, Stop and the draft height. The timeline
and preview scroll independently. The workspace selector uses Segmented for
continuous selection feedback. On phones, Chat joins the same radio group.
Scroll up to hold your place across tab changes. Return to the bottom to follow new builds.
Tab from Chat reaches the prompt. Escape returns to the prior workspace tab.
After a mobile build, focus moves to the newly visible preview unless a new
draft is being typed. Errors and pause controls stay next to the composer.
Reduced motion keeps the same selection and build clock. Verify at 390 × 844
and 1440 × 900, in both themes, with keyboard, touch and forced colors.

Run from the repository root. The browser suite opens the case from the site
collection after the host registers the route. Use `V0_PORT` to change the test
port. Set `V0_LOCAL_HOST=1` only when that local site is already running.

```sh
npm run typecheck
npm run coverage -- --config site/cases/v0/vitest.config.ts
npm run e2e -- --config=site/cases/v0/playwright.config.ts
```

The iteration model follows the public [v0 version workflow](https://v0.app/docs/versions)
and [code viewer](https://v0.app/docs/code-editing). The original sandbox limits
edits to one audited, deterministic dashboard template.
