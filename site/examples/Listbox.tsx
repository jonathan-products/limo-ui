import { Listbox } from "@limo-ui/react"

const options = [
  { value: "inbox", label: "Inbox" },
  { value: "backlog", label: "Backlog" },
  { value: "progress", label: "In progress" },
  { value: "review", label: "In review" },
  { value: "archived", label: "Archived", disabled: true },
]

export default function ListboxExample() {
  return <Listbox label="Move issue to" options={options} defaultValue="backlog" />
}
