import { DescriptionList } from "@limo-ui/react"

const items = [
  { id: "owner", term: "Owner", description: "Design systems" },
  { id: "language", term: "Language", description: "English" },
  { id: "access", term: "Access", description: "Workspace members" },
]

export default function DescriptionListExample() {
  return <DescriptionList items={items} />
}
