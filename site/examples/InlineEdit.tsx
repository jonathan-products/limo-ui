import { InlineEdit } from "@limo-ui/react"

export default function InlineEditExample() {
  return (
    <InlineEdit
      label="Project name"
      defaultValue="Studio notebook"
      validate={(value) => (value.length > 36 ? "Use 36 characters or fewer." : undefined)}
    />
  )
}
