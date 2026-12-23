<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/limo-dark.svg">
  <img src="public/limo.svg" width="92" alt="Limo UI">
</picture>

# Limo UI

### React components that move with your content.

**From a single input to a multi-step form, a chat composer, or a live task.**<br>
Try working examples, tune the design tokens, and take the CSS back to your app.<br>
Built with TypeScript, Base UI, and plain CSS.

[![Preview](https://img.shields.io/badge/preview-0.1.0-111111)](package.json)
[![React](https://img.shields.io/badge/React-18.2%20%7C%2019-111111?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-typed-3178c6?logo=typescript&logoColor=white)](src/index.ts)
[![License](https://img.shields.io/badge/license-MIT-111111)](LICENSE)

**[Playground](https://limoui.com/)** &nbsp;·&nbsp; **[Components](https://limoui.com/#/components)** &nbsp;·&nbsp; **[Cases](https://limoui.com/#/cases)** &nbsp;·&nbsp; **[Design tokens](https://limoui.com/#/tokens)** &nbsp;·&nbsp; **[Docs](https://limoui.com/#/docs)** &nbsp;·&nbsp; **[Roadmap](docs/roadmap.md)**

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/playground-dark.png">
  <img src="docs/images/playground-light.png" width="960" alt="The Limo UI playground with Soft selected, showing AI Chat, notification preferences, a multi-step form, an AI task, team access, and animated text.">
</picture>

</div>

<br>

## Try it in 30 seconds

Open [AI Chat](https://limoui.com/#/components/AIChat) and select **Load sample conversation**. Scroll up in the conversation, then select **Stream sample reply**. The conversation stays where you are reading while new output arrives; select **Jump to latest** to see it at the bottom.

Also try [AI Task](https://limoui.com/#/components/AITask): use the **Pause task** and **Resume task** controls to pause and start the local timed demo.

In the [Stack AI case](https://limoui.com/#/cases/stack-ai), enable **Fail next attempt**, select **Test step**, then **Retry** the failed step. Inspect the run trace, then select **Run workflow**. No API key.

## Is Limo UI for you?

If you build React apps, you probably make the same small decisions in several places. How should a menu open near the bottom of the screen? What happens to a form when the next step is twice as tall? Should a focus ring move the text?

Limo UI gives those decisions a shared home.

- **Start with Soft.** Rounded surfaces, quiet shadows, and a neutral palette keep the focus on what you are editing. A focus ring expands around the field while the caret stays put.
- **Try the interaction.** Open the role picker in [Team Access](site/examples/TeamAccess.tsx), then try the [standalone Select](site/examples/Select.tsx). They share a popup, keyboard controls, and a checkmark for the current value.
- **Change the feel.** Compare three presets, resize a preview, or tune spacing, corners, shadows, color, and motion independently. Copy the resulting CSS from the Tokens page.
- **Bring your own data.** The [chat](site/examples/AIChat.tsx) and [task](site/examples/AITask.tsx) demos run locally. Your application controls messages, files, progress, cancellation, and permissions.

Open [Cases](https://limoui.com/#/cases) to try a complete issue tracker, workflow builder or palette assistant. Each links to the controls it uses. See [source and local setup](docs/README.md#product-cases).

This is a design preview. The [roadmap](docs/roadmap.md) distinguishes working examples from proposed components and patterns. APIs may change before a stable release.

## Quick start

Open the [live playground](https://limoui.com/) or follow the [development guide](docs/README.md) to work locally.

**1 · Run the playground.** Use Node.js 24 and npm.

```sh
git clone https://github.com/jonathan-products/limo-ui.git
cd limo-ui
npm ci
npm run dev
```

Open [localhost:5188](http://127.0.0.1:5188/). Choose **Compare** and toggle notifications while the panels are moving. Use **Components** to inspect the code behind any example.

**2 · Build a local package.** This preview installs from a tarball. The same build also produces a standalone playground at `site-dist/Limo-UI.html`.

```sh
npm run build
npm pack
```

**3 · Use it in your app.** Copy the tarball into a React 18.2 or 19 project and install it.

```sh
npm install ./limo-ui-react-0.1.0.tgz
```

Load the stylesheet once in your app. Here's a complete role picker.

```tsx
"use client"

import { useState } from "react"
import { Select } from "@limo-ui/react"
import "@limo-ui/react/styles.css"

const roles = ["Editor", "Viewer", "Admin"].map((label) => ({ label, value: label }))

export function RolePicker() {
  const [role, setRole] = useState("Editor")

  return (
    <Select
      aria-label="Team role"
      value={role}
      options={roles}
      onValueChange={setRole}
    />
  )
}
```

## Make it yours

Set `data-limo-theme="dark"` on `<html>` to include menus and dialogs rendered in portals. Load overrides after the library stylesheet. For example, this keeps Soft's palette and makes controls a little tighter and quicker.

```css
:root {
  --limo-unit: 3.5px;
  --limo-rounding: 1;
  --limo-speed: 0.85;
}
```

[Browse all tokens](src/tokens.css) · [Try the interaction checklist](docs/design-review.md) · [Read the development guide](docs/README.md)

## Contributing

Start with a [working example](site/examples) or an item on the [roadmap](docs/roadmap.md). For interaction changes, include the steps to reproduce the behavior with a pointer and a keyboard. Check narrow layouts, dark mode, and reduced motion.

```sh
npm run coverage
npx playwright install chromium
npm run e2e
npm run check:package
```

## License

[MIT](LICENSE) for the code. See [credits](docs/README.md#credits) for the libraries, fonts, and separately licensed demo photos.
