import { ScrollArea, Stack, Text } from "@limo-ui/react"

export default function Example() {
  return (
    <ScrollArea aria-label="Recent activity" maxHeight="7rem">
      <Stack>
        {["Cam opened a review", "Zuri added a file", "Mira published the notes", "Cam invited the team", "Zuri closed the issue"].map((entry) => (
          <Text key={entry}>{entry}</Text>
        ))}
      </Stack>
    </ScrollArea>
  )
}
