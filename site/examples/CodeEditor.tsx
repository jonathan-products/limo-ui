import { CodeEditor } from "@limo-ui/react"

export default function Example() {
  return (
    <CodeEditor
      label="JavaScript"
      defaultValue={"function total(values) {\n  return values.reduce((sum, value) => sum + value, 0)\n}\n"}
    />
  )
}
