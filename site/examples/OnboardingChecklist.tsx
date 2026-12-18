import { useState } from "react"
import { OnboardingChecklist } from "@limo-ui/react"

const initial = [
  { id: "profile", label: "Create your profile", completed: true },
  { id: "workspace", label: "Set up a workspace", completed: false },
  { id: "invite", label: "Invite a teammate", completed: false },
]

export default function Example() {
  const [items, setItems] = useState(initial)
  return (
    <OnboardingChecklist
      items={items}
      onCheckedChange={(id, completed) =>
        setItems((current) => current.map((item) => (item.id === id ? { ...item, completed } : item)))
      }
    />
  )
}
