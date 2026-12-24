import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { expect, it, vi } from "vitest"
import { LimoLocaleProvider, type LimoLocale } from "../src/locale"
import {
  APIKeyManager,
  AuditLog,
  ConnectedAccounts,
  IntegrationDirectory,
  MCPServerSetup,
  WebhookEditor,
} from "../src/integrations/index"

const integrations = [
  {
    id: "calendar",
    name: "Calendar",
    description: "Bring events into a workspace.",
    category: "Scheduling",
    status: "connected" as const,
  },
  {
    id: "tickets",
    name: "Issue tracker",
    description: "Link issues and projects.",
    category: "Planning",
    status: "available" as const,
  },
]

it("filters a directory by keyword and category and delegates opening", async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  render(<IntegrationDirectory label="Integrations" integrations={integrations} onOpen={open} />)
  await user.selectOptions(screen.getByRole("combobox", { name: "Category" }), "Planning")
  expect(screen.queryByRole("button", { name: /Calendar/ })).toBeNull()
  await user.type(screen.getByRole("searchbox", { name: "Search integrations" }), "projects")
  await user.click(screen.getByRole("button", { name: "Set up Issue tracker" }))
  expect(open).toHaveBeenCalledWith("tickets")
})

it("asks for account disconnection and handles asynchronous failure and retry", async () => {
  const user = userEvent.setup()
  const disconnect = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined)
  render(
    <ConnectedAccounts
      label="Accounts"
      accounts={[{ id: "one", provider: "Calendar", account: "Studio", status: "connected" }]}
      onDisconnect={disconnect}
    />,
  )
  const trigger = screen.getByRole("button", { name: "Disconnect Calendar" })
  await user.click(trigger)
  const dialog = screen.getByRole("alertdialog", { name: "Disconnect Calendar?" })
  expect(disconnect).not.toHaveBeenCalled()
  await user.click(within(dialog).getByRole("button", { name: "Disconnect" }))
  expect(await within(dialog).findByRole("alert")).toHaveTextContent("Could not complete this action")
  await user.click(within(dialog).getByRole("button", { name: "Disconnect" }))
  expect(disconnect.mock.calls).toEqual([["one"], ["one"]])
  expect(screen.queryByRole("alertdialog")).toBeNull()
  expect(trigger).toHaveFocus()
})

it("shows only a short key prefix and delegates key creation and confirmed revocation", async () => {
  const user = userEvent.setup()
  const create = vi.fn(async () => {})
  const revoke = vi.fn(async () => {})
  render(
    <APIKeyManager
      label="API keys"
      keys={[{ id: "existing", name: "Studio runner", prefix: "sensitive-suffix", status: "active" }]}
      onCreate={create}
      onRevoke={revoke}
    />,
  )
  expect(screen.getByText("sensit••••")).toBeVisible()
  expect(screen.queryByText(/sensitive-suffix/)).toBeNull()
  await user.type(screen.getByRole("textbox", { name: "Key name" }), "  Local runner  ")
  await user.click(screen.getByRole("button", { name: "Create key" }))
  expect(create).toHaveBeenCalledWith("Local runner")
  await user.click(screen.getByRole("button", { name: "Revoke Studio runner" }))
  const dialog = screen.getByRole("alertdialog", { name: "Revoke Studio runner?" })
  await user.click(within(dialog).getByRole("button", { name: "Revoke key" }))
  expect(revoke).toHaveBeenCalledWith("existing")
})

it("requires a valid HTTPS webhook and at least one known event before submit", async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(<WebhookEditor events={[{ id: "issue.updated", label: "Issue updated" }]} onSave={save} />)
  const name = screen.getByRole("textbox", { name: "Name" })
  const endpoint = screen.getByRole("textbox", { name: "Endpoint URL" })
  await user.type(name, "Issue webhook")
  await user.type(endpoint, "http://example.test/hook")
  await user.click(screen.getByRole("button", { name: "Save webhook" }))
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid HTTPS URL.")
  expect(save).not.toHaveBeenCalled()
  await user.clear(endpoint)
  await user.type(endpoint, "https://example.test/hook")
  await user.click(screen.getByRole("button", { name: "Save webhook" }))
  expect(screen.getByRole("alert")).toHaveTextContent("Select at least one event.")
  await user.click(screen.getByRole("checkbox", { name: "Issue updated" }))
  await user.click(screen.getByRole("button", { name: "Save webhook" }))
  expect(save).toHaveBeenCalledWith({
    name: "Issue webhook",
    url: "https://example.test/hook",
    events: ["issue.updated"],
    enabled: true,
  })
})

it("switches MCP transports and emits only the settings of the chosen transport", async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(<MCPServerSetup onSave={save} />)
  await user.type(screen.getByRole("textbox", { name: "Server name" }), "Local notes")
  await user.type(screen.getByRole("textbox", { name: "Endpoint URL" }), "https://example.test/mcp")
  await user.selectOptions(screen.getByRole("combobox", { name: "Transport" }), "stdio")
  expect(screen.queryByRole("textbox", { name: "Endpoint URL" })).toBeNull()
  await user.type(screen.getByRole("textbox", { name: "Command" }), "notes-adapter")
  await user.type(screen.getByRole("textbox", { name: "Arguments, one per line" }), "--local\nStudio notes")
  await user.click(screen.getByRole("button", { name: "Save server" }))
  expect(save).toHaveBeenCalledWith({
    name: "Local notes",
    transport: "stdio",
    command: "notes-adapter",
    args: ["--local", "Studio notes"],
  })
})

it("browses filtered audit entries and reveals event details", async () => {
  const user = userEvent.setup()
  render(
    <AuditLog
      label="Workspace audit log"
      events={[
        {
          id: "a",
          action: "Key created",
          actor: "Ari",
          target: "Development",
          timestamp: "10:44",
          category: "Keys",
          detail: "Created a new key.",
        },
        {
          id: "b",
          action: "Account connected",
          actor: "Noor",
          target: "Calendar",
          timestamp: "10:50",
          category: "Accounts",
        },
      ]}
    />,
  )
  const region = screen.getByRole("region", { name: "Workspace audit log" })
  await user.selectOptions(within(region).getByRole("combobox", { name: "Category" }), "Keys")
  expect(within(region).queryByText("Account connected")).toBeNull()
  const summary = within(region).getByText("Key created")
  await user.click(summary)
  expect(within(region).getByText("Created a new key.")).toBeVisible()
  await user.type(within(region).getByRole("searchbox", { name: "Search audit events" }), "missing")
  expect(within(region).getByText("No matching events.")).toBeVisible()
})

it("keeps unavailable integrations read-only and displays the empty directory state", async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  render(
    <IntegrationDirectory
      label="Integrations"
      integrations={[
        ...integrations,
        {
          id: "hidden",
          name: "Document library",
          description: "Shared files",
          category: "Knowledge",
          status: "unavailable",
        },
      ]}
      onOpen={open}
    />,
  )
  expect(screen.getByText("Unavailable")).toBeVisible()
  expect(screen.queryByRole("button", { name: /Document library/ })).toBeNull()
  await user.click(screen.getByRole("button", { name: "Manage Calendar" }))
  expect(open).toHaveBeenCalledWith("calendar")
  await user.type(screen.getByRole("searchbox", { name: "Search integrations" }), "xyz")
  expect(screen.getByRole("status")).toHaveTextContent("No matching integrations.")
})

it("reports reconnect errors and allows a new account to connect", async () => {
  const user = userEvent.setup()
  const connect = vi.fn().mockRejectedValueOnce(new Error("account expired")).mockResolvedValue(undefined)
  const { rerender } = render(
    <ConnectedAccounts
      label="Accounts"
      accounts={[
        { id: "old", provider: "Calendar", account: "Studio", status: "expired" },
        { id: "new", provider: "Notes", account: "Notebook", status: "disconnected" },
      ]}
      onConnect={connect}
    />,
  )
  await user.click(screen.getByRole("button", { name: "Reconnect Calendar" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not connect this account.")
  await user.click(screen.getByRole("button", { name: "Connect Notes" }))
  expect(connect.mock.calls).toEqual([["old"], ["new"]])
  rerender(<ConnectedAccounts label="Accounts" accounts={[]} />)
  expect(screen.getByRole("status")).toHaveTextContent("No connected accounts.")
})

it("renders revoked key metadata as read-only, retries creation errors and supports an empty manager", async () => {
  const user = userEvent.setup()
  const create = vi.fn().mockRejectedValueOnce(new Error("temporary")).mockResolvedValueOnce(undefined)
  const { rerender } = render(
    <APIKeyManager
      label="Keys"
      keys={[{ id: "one", name: "Old key", status: "revoked", lastUsed: "yesterday" }]}
      onCreate={create}
    />,
  )
  expect(screen.getByText("Revoked")).toBeVisible()
  expect(screen.getByText("Last used yesterday")).toBeVisible()
  expect(screen.queryByRole("button", { name: "Revoke Old key" })).toBeNull()
  await user.type(screen.getByRole("textbox", { name: "Key name" }), "New key")
  await user.click(screen.getByRole("button", { name: "Create key" }))
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not create the key.")
  await user.click(screen.getByRole("button", { name: "Create key" }))
  expect(await screen.findByRole("status")).toHaveTextContent("Key created.")
  rerender(<APIKeyManager label="Keys" keys={[]} />)
  expect(screen.getByRole("status")).toHaveTextContent("No keys yet.")
})

it("allows cancelling a destructive action before starting a request", async () => {
  const user = userEvent.setup()
  const revoke = vi.fn()
  render(
    <APIKeyManager
      label="Keys"
      keys={[{ id: "one", name: "Run key", status: "active" }]}
      onRevoke={revoke}
    />,
  )
  const trigger = screen.getByRole("button", { name: "Revoke Run key" })
  await user.click(trigger)
  const modal = screen.getByRole("alertdialog", { name: "Revoke Run key?" })
  await user.click(within(modal).getByRole("button", { name: "Cancel" }))
  expect(revoke).not.toHaveBeenCalled()
  expect(trigger).toHaveFocus()
})

it("drops old webhook events and disallows credentials and fragments in endpoints", async () => {
  const user = userEvent.setup()
  const save = vi.fn().mockRejectedValueOnce(new Error("temporary")).mockResolvedValueOnce(undefined)
  render(
    <WebhookEditor
      events={[{ id: "current", label: "Current event" }]}
      defaultValue={{
        name: "Webhook",
        url: "https://user:pass@example.test#hook",
        events: ["removed", "current"],
        enabled: false,
      }}
      onSave={save}
    />,
  )
  const submit = screen.getByRole("button", { name: "Save webhook" })
  await user.click(submit)
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid HTTPS URL.")
  const endpoint = screen.getByRole("textbox", { name: "Endpoint URL" })
  await user.clear(endpoint)
  await user.type(endpoint, "https://example.test")
  await user.click(screen.getByRole("switch", { name: "Enabled" }))
  await user.click(submit)
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not save these settings.")
  expect(save).toHaveBeenLastCalledWith({
    name: "Webhook",
    url: "https://example.test/",
    events: ["current"],
    enabled: true,
  })
  await user.click(screen.getByRole("checkbox", { name: "Current event" }))
  await user.click(submit)
  expect(screen.getByRole("alert")).toHaveTextContent("Select at least one event.")
})

it("requires an MCP name and a valid endpoint and does not submit inactive command settings", async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  render(
    <MCPServerSetup
      defaultValue={{ name: "", transport: "stdio", command: "local-adapter", args: ["notes"] }}
      onSave={save}
    />,
  )
  const submit = screen.getByRole("button", { name: "Save server" })
  await user.click(submit)
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a server name.")
  await user.type(screen.getByRole("textbox", { name: "Server name" }), "Documents")
  await user.clear(screen.getByRole("textbox", { name: "Command" }))
  await user.click(submit)
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a command.")
  await user.selectOptions(screen.getByRole("combobox", { name: "Transport" }), "streamable-http")
  await user.click(submit)
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid HTTPS URL.")
  await user.type(screen.getByRole("textbox", { name: "Endpoint URL" }), "https://example.test/mcp")
  await user.click(submit)
  expect(save).toHaveBeenCalledWith({
    name: "Documents",
    transport: "streamable-http",
    url: "https://example.test/mcp",
  })
})

it("preserves category IDs and bilingual search input across directory and audit locale changes", async () => {
  const user = userEvent.setup()
  const open = vi.fn()
  function View({ locale }: { locale: LimoLocale }) {
    const zh = locale === "zh-CN"
    return (
      <LimoLocaleProvider locale={locale}>
        <IntegrationDirectory
          label="Directory"
          integrations={[
            {
              id: "calendar",
              name: zh ? "团队日历" : "Calendar",
              description: "Raw description",
              category: "schedule",
              categoryLabel: zh ? "日程" : "Scheduling",
              searchAliases: ["Calendar", "团队日历", "Scheduling", "日程"],
            },
            {
              id: "issues",
              name: "Issues",
              description: "Raw description",
              category: "planning",
              categoryLabel: zh ? "计划" : "Planning",
            },
          ]}
          onOpen={open}
        />
        <AuditLog
          label="Audit"
          events={[
            {
              id: "1",
              action: zh ? "事件更新" : "Event updated",
              actor: "Avery",
              timestamp: "09:00",
              category: "schedule",
              categoryLabel: zh ? "日程" : "Scheduling",
              searchAliases: ["Event updated", "事件更新", "Scheduling", "日程"],
            },
            {
              id: "2",
              action: "Raw action",
              actor: "Avery",
              timestamp: "09:01",
              category: "planning",
              categoryLabel: zh ? "计划" : "Planning",
            },
          ]}
        />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  const directory = screen.getByRole("region", { name: "Directory" })
  const audit = screen.getByRole("region", { name: "Audit" })
  await user.selectOptions(within(directory).getByRole("combobox", { name: "Category" }), "schedule")
  await user.selectOptions(within(audit).getByRole("combobox", { name: "Category" }), "schedule")
  await user.type(within(directory).getByRole("searchbox"), "Calendar")
  await user.type(within(audit).getByRole("searchbox"), "Event updated")
  rerender(<View locale="zh-CN" />)
  expect(within(directory).getByRole("combobox", { name: "分类" })).toHaveValue("schedule")
  expect(within(audit).getByRole("combobox", { name: "分类" })).toHaveValue("schedule")
  expect(within(directory).getByRole("searchbox")).toHaveValue("Calendar")
  expect(within(audit).getByRole("searchbox")).toHaveValue("Event updated")
  expect(within(directory).getByRole("option", { name: "日程" })).toBeInTheDocument()
  expect(within(audit).getByText("事件更新")).toBeVisible()
  expect(within(audit).queryByText("Raw action")).not.toBeInTheDocument()
  await user.click(within(directory).getByRole("button", { name: "设置 团队日历" }))
  expect(open).toHaveBeenCalledWith("calendar")
  await user.clear(within(directory).getByRole("searchbox"))
  await user.type(within(directory).getByRole("searchbox"), "团队日历")
  rerender(<View locale="en" />)
  expect(within(directory).getByRole("button", { name: "Set up Calendar" })).toBeVisible()
})

it("updates credential and editor error text after a locale switch without altering identifiers or inputs", async () => {
  const user = userEvent.setup()
  const create = vi.fn(async () => {})
  const save = vi.fn(async () => {})
  function View({ locale }: { locale: LimoLocale }) {
    return (
      <LimoLocaleProvider locale={locale}>
        <APIKeyManager
          label="Keys"
          keys={[{ id: "key1", name: "Raw name", prefix: "metadata-only", status: "active" }]}
          onCreate={create}
        />
        <WebhookEditor events={[{ id: "issue.updated", label: "Raw event" }]} onSave={save} />
      </LimoLocaleProvider>
    )
  }
  const { rerender } = render(<View locale="en" />)
  expect(screen.getByText("metada••••")).toBeVisible()
  await user.type(screen.getByRole("textbox", { name: "Key name" }), "my runner")
  await user.type(screen.getByRole("textbox", { name: "Name" }), "raw hook")
  await user.type(screen.getByRole("textbox", { name: "Endpoint URL" }), "http://example.test")
  await user.click(screen.getByRole("button", { name: "Save webhook" }))
  expect(screen.getByRole("alert")).toHaveTextContent("Enter a valid HTTPS URL.")
  rerender(<View locale="zh-CN" />)
  expect(screen.getByRole("textbox", { name: "密钥名称" })).toHaveValue("my runner")
  expect(screen.getByRole("textbox", { name: "名称" })).toHaveValue("raw hook")
  expect(screen.getByRole("alert")).toHaveTextContent("请输入有效的 HTTPS URL。")
  expect(screen.getByText("Raw name")).toBeVisible()
  await user.click(screen.getByRole("button", { name: "创建密钥" }))
  expect(create).toHaveBeenCalledWith("my runner")
  expect(await screen.findByText("密钥已创建。")).toBeVisible()
  const endpoint = screen.getByRole("textbox", { name: "端点 URL" })
  await user.clear(endpoint)
  await user.type(endpoint, "https://example.test/hook")
  await user.click(screen.getByRole("checkbox", { name: "Raw event" }))
  await user.click(screen.getByRole("button", { name: "保存 Webhook" }))
  expect(save).toHaveBeenCalledWith({
    name: "raw hook",
    url: "https://example.test/hook",
    events: ["issue.updated"],
    enabled: true,
  })
})
