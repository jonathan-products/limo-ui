import { ConnectedAccounts, type ConnectedAccount } from "@limo-ui/react"
import { useState } from "react"

export default function ConnectedAccountsExample() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([
    { id: "calendar", provider: "Team calendar", account: "Studio", status: "connected" },
    { id: "documents", provider: "Document library", account: "Design notes", status: "expired" },
  ])

  const change = (id: string, status: ConnectedAccount["status"]) => {
    setAccounts((items) => items.map((account) => (account.id === id ? { ...account, status } : account)))
  }

  return (
    <ConnectedAccounts
      label="Connected accounts"
      accounts={accounts}
      onDisconnect={(id) => change(id, "disconnected")}
      onConnect={(id) => change(id, "connected")}
    />
  )
}
