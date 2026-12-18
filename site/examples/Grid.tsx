import { Card, Grid } from "@limo-ui/react"

export default function Example() {
  return (
    <Grid minColumnWidth="7rem" gap={2} style={{ width: "100%" }}>
      <Card>Inbox</Card><Card>Calendar</Card><Card>Files</Card>
    </Grid>
  )
}
