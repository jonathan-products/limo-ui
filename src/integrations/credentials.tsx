"use client"

import { clsx } from "clsx"
import { useState, type FormEvent, type ReactNode } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Input } from "../controls/fields.js"
import { Badge } from "../controls/status.js"
import { SettingsConfirmation, useIntegrationAction } from "./actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  connected: "Connected",
  expired: "Connection expired",
  disconnected: "Disconnected",
  disconnect: "Disconnect",
  reconnect: "Reconnect",
  connect: "Connect",
  connectFailure: "Could not connect this account. Try again.",
  emptyAccounts: "No connected accounts.",
  keyName: "Key name",
  create: "Create key",
  createFailure: "Could not create the key. Try again.",
  created: "Key created.",
  emptyKeys: "No keys yet.",
  active: "Active",
  revoked: "Revoked",
  revokeDescription: "Clients using this key will lose access.",
  revokeKey: "Revoke key",
}
const messages = {
  en,
  "zh-CN": {
    connected: "已连接",
    expired: "连接已过期",
    disconnected: "已断开",
    disconnect: "断开连接",
    reconnect: "重新连接",
    connect: "连接",
    connectFailure: "无法连接此账户，请重试。",
    emptyAccounts: "暂无已连接账户。",
    keyName: "密钥名称",
    create: "创建密钥",
    createFailure: "无法创建密钥，请重试。",
    created: "密钥已创建。",
    emptyKeys: "暂无密钥。",
    active: "有效",
    revoked: "已撤销",
    revokeDescription: "使用此密钥的客户端将失去访问权限。",
    revokeKey: "撤销密钥",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

type CredentialTemplates = {
  disconnectTitle: (name: string) => string
  disconnectDescription: (name: string) => string
  disconnectName: (name: string) => string
  connectName: (name: string, expired: boolean) => string
  lastUsed: (time: string) => string
  revokeTitle: (name: string) => string
  revokeName: (name: string) => string
}
const templates = {
  en: {
    disconnectTitle: (name) => "Disconnect " + name + "?",
    disconnectDescription: (name) => "This workspace will lose access to " + name + ".",
    disconnectName: (name) => "Disconnect " + name,
    connectName: (name, expired) => (expired ? "Reconnect " : "Connect ") + name,
    lastUsed: (time) => "Last used " + time,
    revokeTitle: (name) => "Revoke " + name + "?",
    revokeName: (name) => "Revoke " + name,
  },
  "zh-CN": {
    disconnectTitle: (name) => "断开 " + name + " 的连接？",
    disconnectDescription: (name) => "此工作区将失去对 " + name + " 的访问权限。",
    disconnectName: (name) => "断开 " + name + " 的连接",
    connectName: (name, expired) => (expired ? "重新连接 " : "连接 ") + name,
    lastUsed: (time) => "上次使用：" + time,
    revokeTitle: (name) => "撤销 " + name + "？",
    revokeName: (name) => "撤销 " + name,
  },
} satisfies Record<LimoLocale, CredentialTemplates>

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
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const phrase = templates[locale]
  const action = useIntegrationAction()
  const connected = account.status === "connected"
  const expired = account.status === "expired"
  return (
    <li>
      <div className="limo-integration-heading">
        {account.icon && <span aria-hidden="true">{account.icon}</span>}
        <strong>{account.provider}</strong>
        <Badge tone={connected ? "success" : expired ? "warning" : "neutral"}>
          {connected ? copy.connected : expired ? copy.expired : copy.disconnected}
        </Badge>
      </div>
      <div className="limo-integration-row">
        <span>{account.account}</span>
        {connected && onDisconnect && (
          <SettingsConfirmation
            title={phrase.disconnectTitle(account.provider)}
            description={phrase.disconnectDescription(account.account)}
            triggerLabel={phrase.disconnectName(account.provider)}
            confirmLabel={copy.disconnect}
            onConfirm={() => onDisconnect(account.id)}
          />
        )}
        {!connected && onConnect && (
          <Button
            size="sm"
            variant="secondary"
            loading={action.state === "pending"}
            aria-label={phrase.connectName(account.provider, expired)}
            onClick={() => action.run(() => onConnect(account.id))}
          >
            {expired ? copy.reconnect : copy.connect}
          </Button>
        )}
      </div>
      {action.state === "failed" && (
        <div className="limo-integration-error" role="alert">
          {copy.connectFailure}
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
  emptyMessage,
  className,
}: ConnectedAccountsProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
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
            {emptyMessage === undefined ? copy.emptyAccounts : emptyMessage}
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
  const { locale } = useLimoLocale()
  const copy = messages[locale]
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
            aria-label={copy.keyName}
            placeholder={copy.keyName}
            maxLength={100}
            value={name}
            onValueChange={setName}
            readOnly={save.state === "pending"}
          />
          <Button size="sm" type="submit" loading={save.state === "pending"} disabled={!name.trim()}>
            {copy.create}
          </Button>
        </div>
        {save.state === "failed" && (
          <div className="limo-integration-error" role="alert">
            {copy.createFailure}
          </div>
        )}
        {save.state === "complete" && <div role="status">{copy.created}</div>}
      </AdaptiveHeight>
    </form>
  )
}

export function APIKeyManager({
  label,
  keys,
  onCreate,
  onRevoke,
  emptyMessage,
  className,
}: APIKeyManagerProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const phrase = templates[locale]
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
                    {key.status === "active" ? copy.active : copy.revoked}
                  </Badge>
                </div>
                <div className="limo-integration-row">
                  <span>
                    {key.prefix && <code>{key.prefix.slice(0, 6)}••••</code>}
                    {key.lastUsed && <small>{phrase.lastUsed(key.lastUsed)}</small>}
                  </span>
                  {key.status === "active" && onRevoke && (
                    <SettingsConfirmation
                      title={phrase.revokeTitle(key.name)}
                      description={copy.revokeDescription}
                      triggerLabel={phrase.revokeName(key.name)}
                      confirmLabel={copy.revokeKey}
                      onConfirm={() => onRevoke(key.id)}
                    />
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="limo-integration-empty" role="status">
            {emptyMessage === undefined ? copy.emptyKeys : emptyMessage}
          </div>
        )}
      </AdaptiveHeight>
    </section>
  )
}
