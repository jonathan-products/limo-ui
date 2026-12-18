import { RichTextEditor } from "@limo-ui/react"

export default function Example() {
  return (
    <RichTextEditor
      label="Project notes"
      defaultValue={[
        { text: "Review notes", marks: ["bold"] },
        { text: "\nSelect a phrase to apply formatting." },
      ]}
    />
  )
}
