import { RadioGroup } from "@limo-ui/react"

export default function Example() {
  return (
    <RadioGroup
      aria-label="Visibility"
      defaultValue="Private"
      options={["Private", "Team only", "Public"].map((label) => ({ label, value: label }))}
    />
  )
}
