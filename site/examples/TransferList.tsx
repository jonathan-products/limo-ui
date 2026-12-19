import { TransferList } from "@limo-ui/react"

const artifacts = [
  { value: "logs", label: "Build logs" },
  { value: "preview", label: "Preview reports" },
  { value: "accessibility", label: "Accessibility findings" },
  { value: "design", label: "Design review and implementation notes" },
  { value: "releases", label: "Release notes" },
  { value: "security", label: "Security policy", disabled: true },
]

export default function Example() {
  return <TransferList label="Review artifacts" options={artifacts} defaultValue={["releases"]} />
}
