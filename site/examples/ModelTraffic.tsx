import { ModelTraffic } from "@limo-ui/react"

export default function Example() {
  return (
    <ModelTraffic
      models={[
        { id: "a", label: "General", requests: 1200, errors: 4 },
        { id: "b", label: "Reasoning", requests: 480, errors: 8 },
        { id: "c", label: "Vision", requests: 180, errors: 0 },
      ]}
    />
  )
}
