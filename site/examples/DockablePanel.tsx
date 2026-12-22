import { Button, Card, DockablePanel, Heading, Input, Text } from "@limo-ui/react"
import { useState, type CSSProperties } from "react"

const outputs = [
  "Interview notes",
  "Project brief",
  "Research summary",
  "Source list",
  "Working outline",
  "Review notes",
  "Next steps",
  "Archived draft",
]

const workspaces = {
  minBlockSize: 300,
  border: "1px solid var(--limo-border)",
  borderRadius: "var(--limo-radius-lg)",
  background: "var(--limo-subtle)",
}

const wrapButton: CSSProperties = {
  minInlineSize: 0,
  maxInlineSize: "100%",
  blockSize: "auto",
  minBlockSize: "var(--limo-control-md)",
  paddingBlock: "var(--limo-space-2)",
  whiteSpace: "normal",
  overflowWrap: "anywhere",
  textAlign: "start",
}

export default function Example() {
  const [document, setDocument] = useState<string | null>(null)

  return (
    <div style={{ display: "grid", gap: "var(--limo-space-4)", inlineSize: "100%" }}>
      <DockablePanel
        label="Project files"
        panelWidth={232}
        dockBreakpoint={504}
        closeOnEscape
        style={workspaces}
        primary={({ open, openPanel }) => (
          <div style={{ display: "grid", gap: "var(--limo-space-3)", padding: "var(--limo-space-4)" }}>
            <Heading level={3}>Research workspace</Heading>
            {!open && (
              <Button variant="secondary" style={wrapButton} onClick={openPanel}>
                Open project files
              </Button>
            )}
            <Card>
              <Text weight="semibold">{document ?? "Research plan"}</Text>
              <Text size="sm">
                {document
                  ? "Review this file alongside the project panel."
                  : "Choose a file to review beside the workspace."}
              </Text>
            </Card>
          </div>
        )}
      >
        <Input aria-label="Project note" placeholder="Add a note" />
        <ul style={{ display: "grid", gap: "var(--limo-space-2)", padding: 0, listStyle: "none" }}>
          {outputs.map((output) => (
            <li key={output}>
              <Button variant="ghost" style={wrapButton} onClick={() => setDocument(output)}>
                {output}
              </Button>
            </li>
          ))}
        </ul>
      </DockablePanel>
      <DockablePanel
        label="Request details"
        panelWidth={232}
        dockBreakpoint={504}
        side="left"
        defaultOpen={false}
        defaultMode="docked"
        closeOnEscape
        style={workspaces}
        primary={({ openPanel }) => (
          <div style={{ display: "grid", gap: "var(--limo-space-3)", padding: "var(--limo-space-4)" }}>
            <Heading level={3}>Requests</Heading>
            <Card>
              <Button variant="ghost" style={wrapButton} onClick={openPanel}>
                Review access request
              </Button>
            </Card>
          </div>
        )}
      >
        <Text weight="semibold">Design workspace access</Text>
        <Text size="sm">Avery requested editor access to the project.</Text>
        <Input aria-label="Review note" placeholder="Leave a review note" />
      </DockablePanel>
    </div>
  )
}
