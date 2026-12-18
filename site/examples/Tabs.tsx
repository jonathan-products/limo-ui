import { Tabs } from "@limo-ui/react"

export default function Example() {
  return (
    <Tabs
      aria-label="Account settings"
      items={[
        { value: "profile", label: "Profile", content: "Manage your name and profile photo." },
        { value: "billing", label: "Billing", content: "Your plan renews monthly." },
        { value: "team", label: "Team", content: "You have three open seats." },
      ]}
    />
  )
}
