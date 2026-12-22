import { version } from "../package.json"
import { CodeBlock } from "./CodeBlock"
import { SetupPrompt } from "./PromptBlock"
import { buildPackage, setupPrompt } from "./prompts"

export default function Docs() {
  return (
    <main className="page inner-page docs">
      <p className="page-kicker">Documentation</p>
      <h1>Prompt</h1>
      <SetupPrompt text={setupPrompt} />
      <h2 id="manual-installation">Manual Installation</h2>
      <h3>Install the package</h3>
      <p>Use React 18.2 or 19. Build the preview package from source with Node.js 24 and npm.</p>
      <CodeBlock label="Terminal" text={buildPackage} />
      <p>Copy the generated archive into your app directory and install it there.</p>
      <CodeBlock label="Terminal" text={`npm install ./limo-ui-react-${version}.tgz`} />
      <h3>Render a component</h3>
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
      <h2 id="customize-theme">Customize the theme</h2>
      <p>
        Apply <code>data-limo-theme="dark"</code> or <code>data-limo-theme="light"</code> to the HTML
        element so floating menus and dialogs inherit your choices. Create overrides in{" "}
        <a href="#/tokens">Design tokens</a>.
      </p>
      <h2 id="connect-application">Connect your application</h2>
      <p>
        Examples run locally. Pass messages and an <code>onSend</code> handler to{" "}
        <a href="#/components/AIChat">AI Chat</a>. Keep provider keys on your server, validate attachments
        there and supply your own cancellation logic. The library makes no model requests.
      </p>
      <h2 id="credits">Credits</h2>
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
