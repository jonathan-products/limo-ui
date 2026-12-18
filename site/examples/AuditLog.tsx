import { AuditLog, type AuditEvent } from "@limo-ui/react"

const events: AuditEvent[] = [
  {
    id: "latest",
    actor: "Ari",
    action: "Webhook updated",
    target: "Project events",
    timestamp: "11:32",
    category: "Webhooks",
    detail: "Added the project.completed event.",
  },
  {
    id: "previous",
    actor: "Noor",
    action: "Key revoked",
    target: "Staging runner",
    timestamp: "10:20",
    category: "Keys",
  },
  {
    id: "first",
    actor: "Ari",
    action: "Account connected",
    target: "Team calendar",
    timestamp: "09:10",
    category: "Accounts",
  },
]

export default function AuditLogExample() {
  return <AuditLog label="Workspace audit log" events={events} />
}
