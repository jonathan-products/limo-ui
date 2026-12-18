import { Autocomplete } from "@limo-ui/react"

export default function AutocompleteExample() {
  return (
    <Autocomplete
      label="Search documentation"
      placeholder="Try motion"
      options={["Accessibility", "Design tokens", "Motion presets", "Theme configuration"]}
    />
  )
}
