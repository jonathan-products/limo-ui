import { RetentionCohortTable } from "@limo-ui/react"

export default function Example() {
  return (
    <RetentionCohortTable
      label="Weekly retention"
      columns={["Week 0", "Week 1", "Week 2"]}
      cohorts={[
        { label: "Jun 1", size: 75, values: [75, 53, 48] },
        { label: "Jun 8", size: 84, values: [84, 63, null] },
      ]}
    />
  )
}
