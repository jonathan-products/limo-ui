import { Card, ResizablePanels, Text } from "@limo-ui/react"

export default function Example() {
  return (
    <ResizablePanels
      label="Resize file list"
      primary={
        <Card>
          <Text size="sm" weight="semibold">
            Files
          </Text>
          <Text size="sm">Brief</Text>
        </Card>
      }
      secondary={
        <Card>
          <Text size="sm" weight="semibold">
            Preview
          </Text>
          <Text size="sm">Project brief</Text>
        </Card>
      }
    />
  )
}
