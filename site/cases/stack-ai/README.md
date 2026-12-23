# Feedback digest

An original Stack AI-inspired workflow editor for the Limo UI site. Import the named
`StackAICase` from `./StackAICase`. It loads its own `stack-ai.css` and expects the
host to load Limo styles and set the theme on the document for portaled menus.
The simulation runs locally without credentials. The integrated route is `#/cases/stack-ai`.

## Try it

Run `npm run dev -- --port 54647` at the repository root and open
`/site/cases/stack-ai/preview.html` on that server. The preview follows the
browser's color scheme on load. All edits and results live in memory.

1. Choose **Add node → Text input**, change the name and input text. Click or tap
   its outgoing arrow and select **Analyze feedback**. Escape cancels and returns
   focus to the arrow. The inspector lists incoming edges. Select an input name
   to edit it or use its × button to disconnect it.
2. Drag a card or focus it and press an arrow key. Attached curves follow the card.
   The canvas scrolls independently and stacks the graph vertically on narrow screens.
   Zoom changes the view without changing the workflow. On narrow screens use **Show inspector** beside Add node and **Back to canvas** beside Results.
3. Set **Fail next attempt**, then **Run workflow**. Completed inputs remain available
   when the AI step times out. Downstream steps stay pending. **Retry** resumes
   at the failed step. **Stop run** cancels the timer. Editing the graph or content
   clears stale results. Movement preserves them.
4. Inspect **Results** and the selectable **Run trace**. The deterministic simulator
   processes nodes in dependency order at 400 ms per step. It inserts first sentences
   at the first `{{input}}` marker, or appends them when absent. Outputs collect
   upstream text under the configured heading. Times and sample data are fictional.

## Design review and checks

The editor uses the public [WorkflowSurface](../../examples/WorkflowSurface.tsx)
for controlled card selection, node movement and connection ports. The example
owns responsive positions, zoom, graph validation and execution. RunTrace,
DropdownMenu, Popover, Segmented, Field, Input, Textarea, Switch, AdaptiveHeight
and Button come from the same package.

Keep the card under the pointer during drag and reversal. Keyboard movement must
leave focus visible. Changing configuration should keep the inspector header in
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
