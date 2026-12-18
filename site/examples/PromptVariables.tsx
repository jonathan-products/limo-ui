import { PromptVariables } from "@limo-ui/react"

export default function Example() {
  return (
    <PromptVariables
      template="Summarize {{document}} for {{audience}}. End with three questions for {{audience}}."
      labels={{ document: "Document", audience: "Audience" }}
      defaultValue={{ document: "release notes", audience: "support leads" }}
    />
  )
}
