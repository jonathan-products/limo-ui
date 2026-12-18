"use client"

import { clsx } from "clsx"
import { useId, useState, type FormEvent } from "react"
import { AdaptiveHeight } from "../AdaptiveHeight.js"
import { Button } from "../controls/actions.js"
import { Checkbox, Switch } from "../controls/choices.js"
import { Field, Input, Textarea } from "../controls/fields.js"
import { useIntegrationAction } from "./actions.js"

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
  error?: string
  success: string
}) {
  if (error || state === "failed")
    return (
      <div className="limo-integration-error" role="alert">
        {error ?? "Could not save these settings. Try again."}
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
  const id = useId()
  const [name, setName] = useState(defaultValue?.name ?? "")
  const [url, setUrl] = useState(defaultValue?.url ?? "")
  const [selected, setSelected] = useState(defaultValue?.events ?? [])
  const [enabled, setEnabled] = useState(defaultValue?.enabled ?? true)
  const [error, setError] = useState<string>()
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
      setError("Enter a webhook name.")
      return
    }
    if (!endpoint) {
      setError("Enter a valid HTTPS URL.")
      return
    }
    if (!subscribed.length) {
      setError("Select at least one event.")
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
      aria-label="Webhook settings"
      noValidate
      onSubmit={submit}
    >
      <AdaptiveHeight contentClassName="limo-integration-fields">
        <fieldset className="limo-integration-fields" disabled={busy}>
          <Field label="Name">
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
          <Field label="Endpoint URL" description="Use HTTPS without URL credentials.">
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
            <legend className="limo-field-label">Events</legend>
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
            {!events.length && <div id={id}>No available events.</div>}
          </fieldset>
          <Switch
            label="Enabled"
            checked={enabled}
            onCheckedChange={(checked) => {
              setEnabled(checked)
              clearFeedback()
            }}
          />
        </fieldset>
        <SaveFeedback state={action.state} error={error} success="Webhook settings saved." />
      </AdaptiveHeight>
      <Button type="submit" size="sm" loading={busy}>
        Save webhook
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
  const selectId = useId()
  const [transport, setTransport] = useState<MCPServerConfig["transport"]>(
    defaultValue?.transport ?? "streamable-http",
  )
  const [name, setName] = useState(defaultValue?.name ?? "")
  const [url, setUrl] = useState(defaultValue?.transport === "streamable-http" ? defaultValue.url : "")
  const [command, setCommand] = useState(defaultValue?.transport === "stdio" ? defaultValue.command : "")
  const [args, setArgs] = useState(defaultValue?.transport === "stdio" ? defaultValue.args.join("\n") : "")
  const [error, setError] = useState<string>()
  const action = useIntegrationAction()
  const busy = action.state === "pending"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    action.clear()
    const clean = name.trim()
    if (!clean) {
      setError("Enter a server name.")
      return
    }
    let next: MCPServerConfig
    if (transport === "streamable-http") {
      const endpoint = httpsEndpoint(url)
      if (!endpoint) {
        setError("Enter a valid HTTPS URL.")
        return
      }
      next = { name: clean, transport, url: endpoint }
    } else {
      const executable = command.trim()
      if (!executable) {
        setError("Enter a command.")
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
      aria-label="MCP server settings"
      noValidate
      onSubmit={submit}
    >
      <AdaptiveHeight contentClassName="limo-integration-fields">
        <fieldset className="limo-integration-fields" disabled={busy}>
          <Field label="Server name">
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
              Transport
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
              <option value="streamable-http">Streamable HTTP</option>
              <option value="stdio">Standard I/O</option>
            </select>
          </div>
          {transport === "streamable-http" ? (
            <Field label="Endpoint URL" description="Use HTTPS without URL credentials.">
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
              <Field label="Command">
                <Input
                  required
                  value={command}
                  onValueChange={(next) => {
                    setCommand(next)
                    clearFeedback()
                  }}
                />
              </Field>
              <Field label="Arguments, one per line">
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
        <SaveFeedback state={action.state} error={error} success="Server settings saved." />
      </AdaptiveHeight>
      <Button type="submit" size="sm" loading={busy}>
        Save server
      </Button>
    </form>
  )
}
