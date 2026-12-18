import { TagInput } from "@limo-ui/react"

export default function Example() {
  return (
    <TagInput
      label="Project topics"
      name="topic"
      defaultValue={["Design", "Research"]}
      maxTags={6}
      placeholder="Add a topic"
      maxLength={30}
    />
  )
}
