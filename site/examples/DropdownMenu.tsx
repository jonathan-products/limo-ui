import { useState } from "react"
import { DropdownMenu, Button } from "@limo-ui/react"
import { ChevronDown } from "lucide-react"

export default function Example() {
  const [order, setOrder] = useState("date")
  return (
    <DropdownMenu
      trigger={
        <Button variant="secondary">
          Sort by {order}
          <ChevronDown className="limo-menu-chevron" size={15} aria-hidden="true" />
        </Button>
      }
      items={["date", "name", "priority"].map((id) => ({ id, label: id }))}
      onSelect={setOrder}
    />
  )
}
