import { AgentLauncher } from "./AgentLauncher"
import { CopyButton } from "./CodeBlock"

export function SetupPrompt({ text }: { text: string }) {
  return (
    <div className="setup-prompt">
      <CopyButton text={text} label="Copy setup prompt" showText />
      <AgentLauncher text={text} />
    </div>
  )
}

export function PromptBlock({ text }: { text: string }) {
  return (
    <div className="prompt-card">
      <div className="prompt-tools">
        <CopyButton text={text} label="Copy prompt" />
        <AgentLauncher text={text} />
      </div>
      <pre lang="en" tabIndex={0}>
        {text}
      </pre>
    </div>
  )
}
