import { Link, PageHeader } from "@limo-ui/react"

export default function Example() {
  return (
    <PageHeader
      title="Documentation"
      headingLevel={3}
      description="Installation, theming and examples."
      actions={<Link href="#/docs">Read docs</Link>}
    />
  )
}
