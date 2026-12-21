import { Bold, Italic, Underline } from "lucide-react"
import { useState } from "react"
import { Button, Stack, Text, Tooltip, TooltipProvider } from "@limo-ui/react"

const formats = [
  { key: "bold", label: "Bold", description: "Make text bold", Icon: Bold },
  { key: "italic", label: "Italic", description: "Make text italic", Icon: Italic },
  { key: "underline", label: "Underline", description: "Underline text", Icon: Underline, delay: 100 },
] as const

export default function Example() {
  const [saved, setSaved] = useState(false)
  const [formatting, setFormatting] = useState({ bold: false, italic: false, underline: false })
  return (
    <Stack align="start">
      <Tooltip
        content="Save this page to your reading list"
        trigger={
          <Button variant="secondary" onClick={() => setSaved(!saved)}>
            {saved ? "Saved" : "Bookmark"}
          </Button>
        }
      />
      <TooltipProvider delay={500}>
        <Stack direction="row" gap={1} role="group" aria-label="Text formatting">
          {formats.map(({ key, label, description, Icon, ...timing }) => (
            <Tooltip
              key={key}
              {...timing}
              content={description}
              trigger={
                <Button
                  iconOnly
                  variant={formatting[key] ? "secondary" : "ghost"}
                  aria-label={label}
                  aria-pressed={formatting[key]}
                  onClick={() => setFormatting((previous) => ({ ...previous, [key]: !previous[key] }))}
                >
                  <Icon size={16} aria-hidden />
                </Button>
              }
            />
          ))}
        </Stack>
      </TooltipProvider>
      <Text
        size="sm"
        style={{
          fontWeight: formatting.bold ? 700 : undefined,
          fontStyle: formatting.italic ? "italic" : undefined,
          textDecoration: formatting.underline ? "underline" : undefined,
        }}
      >
        Reading list
      </Text>
    </Stack>
  )
}
