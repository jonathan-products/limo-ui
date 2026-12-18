import { ShareDialog } from "@limo-ui/react"

export default function Example() {
  return (
    <ShareDialog
      resource="the design brief"
      description="Choose a role before adding someone to this sample workspace."
      shareUrl="https://example.com/design-brief"
      onInvite={() => true}
    />
  )
}
