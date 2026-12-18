import { ProfileSettings } from "@limo-ui/react"

export default function Example() {
  return (
    <ProfileSettings
      defaultValues={{ name: "Mila Chen", email: "mila@example.com", bio: "Product designer." }}
      onSave={() => true}
    />
  )
}
