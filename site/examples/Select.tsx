import { Select } from "@limo-ui/react"

export default function Example() {
  return (
    <Select
      aria-label="Language"
      defaultValue="English"
      options={["English", "French", "Spanish"].map((label) => ({ value: label, label }))}
    />
  )
}
