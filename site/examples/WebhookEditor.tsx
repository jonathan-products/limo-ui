import { WebhookEditor, type WebhookConfig } from "@limo-ui/react"
import { useState } from "react"

const events = [
  { id: "issue.created", label: "Issue created" },
  { id: "issue.updated", label: "Issue updated" },
  { id: "project.completed", label: "Project completed" },
]

export default function WebhookEditorExample() {
  const [saved, setSaved] = useState<WebhookConfig>()
  return (
    <>
      <WebhookEditor
        events={events}
        defaultValue={{
          name: "Project events",
          url: "https://example.test/webhooks/projects",
          events: ["issue.updated"],
          enabled: true,
        }}
        onSave={setSaved}
      />
      {saved && (
        <p>
          {saved.name} · {saved.events.length} events
        </p>
      )}
    </>
  )
}
