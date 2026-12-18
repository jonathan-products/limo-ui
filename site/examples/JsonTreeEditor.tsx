import { JsonTreeEditor } from "@limo-ui/react"

export default function Example() {
  return (
    <JsonTreeEditor
      defaultValue={{ project: "Atlas", enabled: true, settings: { theme: "system", maxSteps: 4 } }}
    />
  )
}
