import { CodeBlock } from "@limo-ui/react"

const code = "export const space = {\n  small: 8,\n  large: 16,\n} as const"

export default function CodeBlockExample() {
  return <CodeBlock filename="spacing.ts" language="TypeScript" code={code} />
}
