import { ModelPicker } from "@limo-ui/react"

const models = [
  { id: "swift", label: "Swift", provider: "Limo" },
  { id: "deep", label: "Deep", provider: "Limo" },
  { id: "offline", label: "Offline", provider: "Local", disabled: true },
]

export default function Example() {
  return <ModelPicker models={models} defaultValue="swift" />
}
