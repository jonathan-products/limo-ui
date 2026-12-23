# Feedback digest

An original Stack AI-inspired workflow editor for the Limo UI site. Import the named
`StackAICase` from `./StackAICase`. It loads its own `stack-ai.css` and expects the
host to load Limo styles and set the theme on the document for portaled menus.
The simulation runs locally without credentials. The integrated route is `#/cases/stack-ai`.

## Try it

Run `npm run dev -- --port 54647` at the repository root. Open
`http://localhost:54647/#/cases/stack-ai` or select **Cases → Stack AI** on that server.
The site controls the theme. All edits and results live in memory.

1. Open **Add node**, search for **Text input** and press Enter. Edit the name and
   input text. Drag its outgoing port to **Analyze feedback**, or activate the port and
   then the destination with a tap or Enter. Escape cancels and returns focus to
   the port. Select an input name to edit it or use its × button to disconnect it.
2. Drag the background to pan. Move a card with the pointer or arrow keys. Try
   **Box select** or Shift+Enter on another card and align the group in a row or
   column. Escape clears it. Fit the graph with the expand icon. **Node actions**
   opens configuration or duplicates the selected node with its incoming edges.
3. On narrow screens the graph flows downwards. Use **Inspector** in the footer
   and **Back to canvas** next to Results. Edit all source texts in **Test data**.
   In **Configure**, **Test step** evaluates only the selected node and its ancestors.
4. Enable **Fail next attempt** on an AI step and choose **Run workflow**. Inspect
   the error, use **Locate** to focus the node and **Retry** to resume. **Stop run**
   cancels the timer and keeps completed results. Repositioning preserves evidence.
   Editing data, settings or connections clears it.
5. Inspect **Results** and select a **Run trace** row for details. **Show on canvas**
   focuses the corresponding card. Copy a brief or checklist with its copy button.
   The local simulator evaluates nodes in dependency order at 400 ms per step.
   It inserts first sentences at the first `{{input}}` marker or appends them when
   absent. Output nodes collect upstream text. The checklist preserves the introduction
   and adds a box to each finding. The preview and copied text match. Times and
   sample data are fictional.

## Design review and checks

The editor uses the public [WorkflowSurface](../../examples/WorkflowSurface.tsx)
for controlled card selection, node movement and connection ports. The example
owns responsive positions, zoom, graph validation and execution. RunTrace,
DropdownMenu, Popover, Segmented, Field, Input, Textarea, Switch, AdaptiveHeight
and Button come from the same package.

Keep the card under the pointer during drag and reversal. Keyboard movement must
leave focus visible. The dotted grid moves with the graph. The transient wire and
selection rectangle track pointer movement directly and clear on cancellation.
The tool rows stay outside the pannable region. Switching between an armed port and
the toolbar keeps the card under the same coordinates. Changing configuration should keep the inspector header in
place and resize the content. With reduced motion the same final state appears
immediately and the simulation clock continues unchanged. The example rejects
self-links, duplicates, cycles and incoming connections to text inputs.

From the repository root run the following checks.

```sh
npm test -- tests/stack-ai.test.tsx
npm run coverage -- tests/stack-ai.test.tsx --coverage.include='site/cases/stack-ai/{Canvas,StackAICase,Inspector,workflow}.{tsx,ts}' --coverage.reportsDirectory=coverage/stack-ai
npm run e2e -- --config=site/cases/stack-ai/playwright.config.ts
```

The browser suite uses an isolated Vite server on port 54645 by default.
Set `STACK_AI_PORT` to choose a free port.
