import { CodeBlock } from "./CodeBlock"

export default function Docs() {
  return (
    <main className="page inner-page docs">
      <h1>Get started</h1>
      <p className="subtitle">
        Limo UI is an open-source React library built on Base UI. It ships with TypeScript declarations and
        plain CSS.
      </p>
      <h2>Install the package</h2>
      <p>
        Use React 18.2 or 19. This build is distributed locally. From the Limo UI source directory, create a
        package archive.
      </p>
      <CodeBlock label="Terminal" text={"npm ci\nnpm pack"} />
      <p>Move the archive to your app directory. Install it there with your package manager.</p>
      <CodeBlock label="Terminal" text={"npm install ./limo-ui-react-0.1.0.tgz"} />
      <h2>Render a component</h2>
      <p>
        Import the stylesheet once in your entry point. Use a client component for interactions in React
        Server Components frameworks.
      </p>
      <CodeBlock
        label="Example.tsx"
        text={
          '"use client"\n\nimport { Button, Dialog } from "@limo-ui/react"\nimport "@limo-ui/react/styles.css"\n\nexport default function Example() {\n  return (\n    <Dialog title="Welcome" trigger={<Button>Open dialog</Button>}>\n      Your first Limo UI component.\n    </Dialog>\n  )\n}'
        }
      />
      <h2>Customize the theme</h2>
      <p>
        Apply <code>data-limo-theme="dark"</code> or <code>data-limo-theme="light"</code> to the HTML
        element so floating menus and dialogs inherit your choices. Create overrides in{" "}
        <a href="#/tokens">Design tokens</a>.
      </p>
      <h2>Connect your application</h2>
      <p>
        Examples run locally. Pass messages and an <code>onSend</code> handler to{" "}
        <a href="#/components/AIChat">AI Chat</a>. Keep provider keys on your server, validate attachments
        there and supply your own cancellation logic. The library makes no model requests.
      </p>
      <h2>Credits</h2>
      <p>
        Built on <a href="https://base-ui.com">Base UI</a> and <a href="https://daypicker.dev">DayPicker</a>
        , with <a href="https://lucide.dev">Lucide</a> icons and Geist type. Demo photographs are from{" "}
        <a href="https://unsplash.com/license">Unsplash</a>, including{" "}
        <a href="https://unsplash.com/photos/zAjdgNXsMeg">Luca Bravo’s lake</a>. Photos are separate from
        the MIT-licensed component code.
      </p>
    </main>
  )
}
