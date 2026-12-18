"use client"

import { clsx } from "clsx"
import { useState, type FormEvent, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge } from "../controls/status.js"
import { SettingsConfirmation, useIntegrationAction } from "./actions.js"

export interface ConnectedAccount {
  id: string
  provider: string
  account: string
  status: "connected" | "expired" | "disconnected"
  icon?: ReactNode
}

export interface ConnectedAccountsProps {
  label: string
  accounts: readonly ConnectedAccount[]
  onDisconnect?: (id: string) => void | Promise<void>
  onConnect?: (id: string) => void | Promise<void>
  emptyMessage?: ReactNode
  className?: string
}

function ConnectedAccountEntry({
  account,
  onConnect,
  onDisconnect,
}: {
  account: ConnectedAccount
  onConnect?: ConnectedAccountsProps["onConnect"]
  onDisconnect?: ConnectedAccountsProps["onDisconnect"]
}) {
  const action = useIntegrationAction()
  const connected = account.status === "connected"
  const expired = account.status === "expired"
  return (
    <li>
      <div className="limo-integration-heading">
        {account.icon && <span aria-hidden="true">{account.icon}</span>}
        <strong>{account.provider}</strong>
        <Badge tone={connected ? "success" : expired ? "warning" : "neutral"}>
          {connected ? "Connected" : expired ? "Connection expired" : "Disconnected"}
        </Badge>
      </div>
      <div className="limo-integration-row">
        <span>{account.account}</span>
        {connected && onDisconnect && (
          <SettingsConfirmation
            title={"Disconnect " + account.provider + "?"}
            description={"This workspace will lose access to " + account.account + "."}
            triggerLabel={"Disconnect " + account.provider}
            confirmLabel="Disconnect"
            onConfirm={() => onDisconnect(account.id)}
          />
        )}
        {!connected && onConnect && (
          <Button
            size="sm"
            variant="secondary"
            loading={action.state === "pending"}
            aria-label={(expired ? "Reconnect " : "Connect ") + account.provider}
            onClick={() => action.run(() => onConnect(account.id))}
          >
            {expired ? "Reconnect" : "Connect"}
          </Button>
        )}
      </div>
      {action.state === "failed" && (
        <div className="limo-integration-error" role="alert">
          Could not connect this account. Try again.
        </div>
      )}
    </li>
  )
}

export function ConnectedAccounts({
  label,
  accounts,
  onDisconnect,
  onConnect,
  emptyMessage = "No connected accounts.",
  className,
}: ConnectedAccountsProps) {
  return (
    <section className={clsx("limo-connections", className)} aria-label={label}>
      <AdaptiveHeight>
        {accounts.length ? (
          <ul className="limo-integration-results">
            {accounts.map((account) => (
              <ConnectedAccountEntry
                key={account.id}
                account={account}
                onConnect={onConnect}
                onDisconnect={onDisconnect}
              />
            ))}
          </ul>
        ) : (
          <div className="limo-integration-empty" role="status">
            {emptyMessage}
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}

export interface APIKeySummary {
  id: string
  name: string
  /** Metadata prefix for identifying a key. Only its first six characters will display. */
  prefix?: string
  status: "active" | "revoked"
  lastUsed?: string
}

export interface APIKeyManagerProps {
  label: string
  keys: readonly APIKeySummary[]
  onCreate?: (name: string) => void | Promise<void>
  onRevoke?: (id: string) => void | Promise<void>
  emptyMessage?: ReactNode
  className?: string
}

function CreateKey({ onCreate }: { onCreate: NonNullable<APIKeyManagerProps["onCreate"]> }) {
  const [name, setName] = useState("")
  const save = useIntegrationAction()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = name.trim()
    if (!clean) return
    if (await save.run(() => onCreate(clean))) setName("")
  }
  return (
    <form className="limo-key-create" onSubmit={submit}>
      <AdaptiveHeight contentClassName="limo-key-layout">
        <div className="limo-integration-actions">
          <Input
            aria-label="Key name"
            placeholder="Key name"
            maxLength={100}
            value={name}
            onValueChange={setName}
            readOnly={save.state === "pending"}
          />
          <Button size="sm" type="submit" loading={save.state === "pending"} disabled={!name.trim()}>
            Create key
          </Button>
        </div>
        {save.state === "failed" && (
          <div className="limo-integration-error" role="alert">
            Could not create the key. Try again.
          </div>
        )}
        {save.state === "complete" && <div role="status">Key created.</div>}
      </AdaptiveHeight>
    </form>
  )
}

export function APIKeyManager({
  label,
  keys,
  onCreate,
  onRevoke,
  emptyMessage = "No keys yet.",
  className,
}: APIKeyManagerProps) {
  return (
    <section className={clsx("limo-api-keys", className)} aria-label={label}>
      {onCreate && <CreateKey onCreate={onCreate} />}
      <AdaptiveHeight>
        {keys.length ? (
          <ul className="limo-integration-results">
            {keys.map((key) => (
              <li key={key.id}>
                <div className="limo-integration-heading">
                  <strong>{key.name}</strong>
                  <Badge tone={key.status === "active" ? "success" : "neutral"}>
                    {key.status === "active" ? "Active" : "Revoked"}
                  </Badge>
                </div>
                <div className="limo-integration-row">
                  <span>
                    {key.prefix && <code>{key.prefix.slice(0, 6)}••••</code>}
                    {key.lastUsed && <small>Last used {key.lastUsed}</small>}
                  </span>
                  {key.status === "active" && onRevoke && (
                    <SettingsConfirmation
                      title={"Revoke " + key.name + "?"}
                      description="Clients using this key will lose access."
                      triggerLabel={"Revoke " + key.name}
                      confirmLabel="Revoke key"
                      onConfirm={() => onRevoke(key.id)}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="limo-integration-empty" role="status">
            {emptyMessage}
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}
