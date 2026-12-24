"use client"

import { clsx } from "clsx"
import { useId, useState, type FormEvent } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox, Switch } from "../controls/choices.js"
import { Field, Input, Textarea } from "../controls/fields.js"
import { useIntegrationAction } from "./actions.js"
import { useLimoLocale, type LimoLocale } from "../locale.js"

const en = {
  saveFailed: "Could not save these settings. Try again.",
  webhookNameError: "Enter a webhook name.",
  urlError: "Enter a valid HTTPS URL.",
  selectEventError: "Select at least one event.",
  webhookSettings: "Webhook settings",
  name: "Name",
  endpoint: "Endpoint URL",
  https: "Use HTTPS without URL credentials.",
  events: "Events",
  noEvents: "No available events.",
  enabled: "Enabled",
  webhookSaved: "Webhook settings saved.",
  saveWebhook: "Save webhook",
  serverNameError: "Enter a server name.",
  commandError: "Enter a command.",
  mcpSettings: "MCP server settings",
  serverName: "Server name",
  transport: "Transport",
  streamable: "Streamable HTTP",
  stdio: "Standard I/O",
  command: "Command",
  args: "Arguments, one per line",
  serverSaved: "Server settings saved.",
  saveServer: "Save server",
}
const messages = {
  en,
  "zh-CN": {
    saveFailed: "无法保存设置，请重试。",
    webhookNameError: "请输入 Webhook 名称。",
    urlError: "请输入有效的 HTTPS URL。",
    selectEventError: "请至少选择一个事件。",
    webhookSettings: "Webhook 设置",
    name: "名称",
    endpoint: "端点 URL",
    https: "请使用 HTTPS，URL 不得包含身份凭证。",
    events: "事件",
    noEvents: "没有可用事件。",
    enabled: "已启用",
    webhookSaved: "Webhook 设置已保存。",
    saveWebhook: "保存 Webhook",
    serverNameError: "请输入服务器名称。",
    commandError: "请输入命令。",
    mcpSettings: "MCP 服务器设置",
    serverName: "服务器名称",
    transport: "传输方式",
    streamable: "Streamable HTTP",
    stdio: "标准输入/输出",
    command: "命令",
    args: "参数（每行一个）",
    serverSaved: "服务器设置已保存。",
    saveServer: "保存服务器",
  },
} satisfies Record<LimoLocale, Record<keyof typeof en, string>>

type EditorError = "webhookNameError" | "urlError" | "selectEventError" | "serverNameError" | "commandError"

function httpsEndpoint(input: string) {
  try {
    const url = new URL(input.trim())
    return url.protocol === "https:" && url.hostname && !url.username && !url.password && !url.hash
      ? url.href
      : undefined
  } catch {
    return undefined
  }
}

function SaveFeedback({
  state,
  error,
  success,
}: {
  state: ReturnType<typeof useIntegrationAction>["state"]
  error?: EditorError
  success: string
}) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  if (error || state === "failed")
    return (
      <div className="limo-integration-error" role="alert">
        {error === undefined ? copy.saveFailed : copy[error]}
      </div>
    )
  if (state === "complete") return <div role="status">{success}</div>
  return null
}

export interface WebhookEvent {
  id: string
  label: string
}

export interface WebhookConfig {
  name: string
  url: string
  events: readonly string[]
  enabled: boolean
}

export interface WebhookEditorProps {
  events: readonly WebhookEvent[]
  defaultValue?: WebhookConfig
  onSave: (config: WebhookConfig) => void | Promise<void>
  className?: string
}

export function WebhookEditor({ events, defaultValue, onSave, className }: WebhookEditorProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const id = useId()
  const [name, setName] = useState(defaultValue?.name ?? "")
  const [url, setUrl] = useState(defaultValue?.url ?? "")
  const [selected, setSelected] = useState(defaultValue?.events ?? [])
  const [enabled, setEnabled] = useState(defaultValue?.enabled ?? true)
  const [error, setError] = useState<EditorError>()
  const action = useIntegrationAction()
  const busy = action.state === "pending"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    action.clear()
    const clean = name.trim()
    const endpoint = httpsEndpoint(url)
    const known = new Set(events.map((option) => option.id))
    const subscribed = [...new Set(selected.filter((key) => known.has(key)))]
    if (!clean) {
      setError("webhookNameError")
      return
    }
    if (!endpoint) {
      setError("urlError")
      return
    }
    if (!subscribed.length) {
      setError("selectEventError")
      return
    }
    setError(undefined)
    await action.run(() => onSave({ name: clean, url: endpoint, events: subscribed, enabled }))
  }

  function clearFeedback() {
    setError(undefined)
    action.clear()
  }

  return (
    <form
      className={clsx("limo-integration-editor", className)}
      aria-label={copy.webhookSettings}
      noValidate
      onSubmit={submit}
    >
      <AdaptiveHeight contentClassName="limo-integration-fields">
        <fieldset className="limo-integration-fields" disabled={busy}>
          <Field label={copy.name}>
            <Input
              required
              maxLength={100}
              value={name}
              onValueChange={(next) => {
                setName(next)
                clearFeedback()
              }}
            />
          </Field>
          <Field label={copy.endpoint} description={copy.https}>
            <Input
              type="url"
              required
              value={url}
              placeholder="https://example.com/webhook"
              onValueChange={(next) => {
                setUrl(next)
                clearFeedback()
              }}
            />
          </Field>
          <fieldset className="limo-integration-events" aria-describedby={!events.length ? id : undefined}>
            <legend className="limo-field-label">{copy.events}</legend>
            {events.map((option) => (
              <Checkbox
                key={option.id}
                label={option.label}
                checked={selected.includes(option.id)}
                onCheckedChange={(checked) => {
                  setSelected((items) =>
                    checked ? [...items, option.id] : items.filter((item) => item !== option.id),
                  )
                  clearFeedback()
                }}
              />
            ))}
            {!events.length && <div id={id}>{copy.noEvents}</div>}
          </fieldset>
          <Switch
            label={copy.enabled}
            checked={enabled}
            onCheckedChange={(checked) => {
              setEnabled(checked)
              clearFeedback()
            }}
          />
        </fieldset>
        <SaveFeedback state={action.state} error={error} success={copy.webhookSaved} />
      </AdaptiveHeight>
      <Button type="submit" size="sm" loading={busy}>
        {copy.saveWebhook}
      </Button>
    </form>
  )
}

export type MCPServerConfig =
  | { name: string; transport: "streamable-http"; url: string }
  | { name: string; transport: "stdio"; command: string; args: readonly string[] }

export interface MCPServerSetupProps {
  defaultValue?: MCPServerConfig
  onSave: (config: MCPServerConfig) => void | Promise<void>
  className?: string
}

export function MCPServerSetup({ defaultValue, onSave, className }: MCPServerSetupProps) {
  const { locale } = useLimoLocale()
  const copy = messages[locale]
  const selectId = useId()
  const [transport, setTransport] = useState<MCPServerConfig["transport"]>(
    defaultValue?.transport ?? "streamable-http",
  )
  const [name, setName] = useState(defaultValue?.name ?? "")
  const [url, setUrl] = useState(defaultValue?.transport === "streamable-http" ? defaultValue.url : "")
  const [command, setCommand] = useState(defaultValue?.transport === "stdio" ? defaultValue.command : "")
  const [args, setArgs] = useState(defaultValue?.transport === "stdio" ? defaultValue.args.join("\n") : "")
  const [error, setError] = useState<EditorError>()
  const action = useIntegrationAction()
  const busy = action.state === "pending"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    action.clear()
    const clean = name.trim()
    if (!clean) {
      setError("serverNameError")
      return
    }
    let next: MCPServerConfig
    if (transport === "streamable-http") {
      const endpoint = httpsEndpoint(url)
      if (!endpoint) {
        setError("urlError")
        return
      }
      next = { name: clean, transport, url: endpoint }
    } else {
      const executable = command.trim()
      if (!executable) {
        setError("commandError")
        return
      }
      next = { name: clean, transport, command: executable, args: args.split(/\r?\n/).filter(Boolean) }
    }
    setError(undefined)
    await action.run(() => onSave(next))
  }

  function clearFeedback() {
    setError(undefined)
    action.clear()
  }

  return (
    <form
      className={clsx("limo-integration-editor", className)}
      aria-label={copy.mcpSettings}
      noValidate
      onSubmit={submit}
    >
      <AdaptiveHeight contentClassName="limo-integration-fields">
        <fieldset className="limo-integration-fields" disabled={busy}>
          <Field label={copy.serverName}>
            <Input
              required
              maxLength={100}
              value={name}
              onValueChange={(next) => {
                setName(next)
                clearFeedback()
              }}
            />
          </Field>
          <div className="limo-integration-fields">
            <label className="limo-field-label" htmlFor={selectId}>
              {copy.transport}
            </label>
            <select
              className="limo-integration-select"
              id={selectId}
              value={transport}
              onChange={(event) => {
                setTransport(event.currentTarget.value === "stdio" ? "stdio" : "streamable-http")
                clearFeedback()
              }}
            >
              <option value="streamable-http">{copy.streamable}</option>
              <option value="stdio">{copy.stdio}</option>
            </select>
          </div>
          {transport === "streamable-http" ? (
            <Field label={copy.endpoint} description={copy.https}>
              <Input
                type="url"
                required
                value={url}
                onValueChange={(next) => {
                  setUrl(next)
                  clearFeedback()
                }}
              />
            </Field>
          ) : (
            <>
              <Field label={copy.command}>
                <Input
                  required
                  value={command}
                  onValueChange={(next) => {
                    setCommand(next)
                    clearFeedback()
                  }}
                />
              </Field>
              <Field label={copy.args}>
                <Textarea
                  rows={3}
                  value={args}
                  onValueChange={(next) => {
                    setArgs(next)
                    clearFeedback()
                  }}
                />
              </Field>
            </>
          )}
        </fieldset>
        <SaveFeedback state={action.state} error={error} success={copy.serverSaved} />
      </AdaptiveHeight>
      <Button type="submit" size="sm" loading={busy}>
        {copy.saveServer}
      </Button>
    </form>
  )
}
