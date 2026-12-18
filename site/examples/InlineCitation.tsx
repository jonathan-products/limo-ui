import { InlineCitation } from "@limo-ui/react"

export default function InlineCitationExample() {
  return (
    <p>
      The Soft preset balances a gentle return with a stationary focus treatment.{" "}
      <InlineCitation index={1} source={{ id: "soft", title: "Motion playground", url: "#/" }} />
    </p>
  )
}
