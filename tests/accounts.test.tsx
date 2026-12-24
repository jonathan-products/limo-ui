import { render, screen, within } from "@testing-library/react"
import { renderToString } from "react-dom/server"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { LimoLocaleProvider } from "../src/locale"
import {
  PasswordRecovery,
  PermissionMatrix,
  ProfileSettings,
  ShareDialog,
  SignIn,
  SignUp,
  TwoFactorSetup,
} from "../src/applications/accounts.js"

describe("Account forms", () => {
  it.each([
    ["sign in", <SignIn onSubmit={vi.fn()} />, "password"],
    ["sign up", <SignUp onSubmit={vi.fn()} />, "password"],
    ["verification", <TwoFactorSetup setupKey="example" onVerify={vi.fn()} />, "code"],
  ] as const)("protects %s values before hydration", (_, component, field) => {
    const doc = new DOMParser().parseFromString(renderToString(component), "text/html")
    const form = doc.forms[0]
    expect(form.elements.namedItem(field)).toBeInstanceOf(HTMLInputElement)
    expect(form.method).toBe("post")
    expect(new FormData(form).has(field)).toBe(false)
    expect(form.querySelector<HTMLButtonElement>('button[type="submit"]')?.disabled).toBe(true)
  })

  it("passes credentials to the host once while the request is pending, and offers retry on failure", async () => {
    const user = userEvent.setup()
    let finish!: (accepted: boolean) => void
    const submit = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve
        }),
    )
    render(<SignIn onSubmit={submit} />)
    const enter = screen.getByRole("button", { name: "Sign in" })
    await user.type(screen.getByRole("textbox", { name: "Email" }), "mila@example.com")
    await user.type(screen.getByLabelText("Password"), "sample password")
    await user.click(enter)
    await user.click(enter)
    expect(submit).toHaveBeenCalledExactlyOnceWith({
      email: "mila@example.com",
      password: "sample password",
    })
    expect(enter).toBeDisabled()
    finish(false)
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not sign in")
    expect(enter).toBeEnabled()
    await user.click(enter)
    finish(true)
    expect(await screen.findByRole("status")).toHaveTextContent("Signed in")
  })

  it("validates sign-up information and acknowledgement, then sends it to the host", async () => {
    const user = userEvent.setup()
    const submit = vi.fn()
    render(<SignUp onSubmit={submit} terms="I agree to the workspace terms" />)
    await user.type(screen.getByRole("textbox", { name: "Name" }), "Mila Chen")
    await user.type(screen.getByRole("textbox", { name: "Email" }), "mila@example.com")
    await user.type(screen.getByLabelText("Password"), "sample password")
    await user.click(screen.getByRole("button", { name: "Create account" }))
    expect(submit).not.toHaveBeenCalled()
    await user.click(screen.getByRole("checkbox", { name: "I agree to the workspace terms" }))
    await user.click(screen.getByRole("button", { name: "Create account" }))
    expect(submit).toHaveBeenCalledExactlyOnceWith({
      name: "Mila Chen",
      email: "mila@example.com",
      password: "sample password",
      acceptedTerms: true,
    })
  })

  it("uses the same recovery confirmation across successful requests", async () => {
    const user = userEvent.setup()
    const recover = vi.fn()
    render(<PasswordRecovery onRequest={recover} />)
    await user.type(screen.getByRole("textbox", { name: "Email" }), "mila@example.com")
    await user.click(screen.getByRole("button", { name: "Send recovery link" }))
    expect(recover).toHaveBeenCalledExactlyOnceWith("mila@example.com")
    expect(await screen.findByRole("status")).toHaveTextContent(/if an account matches/i)
  })

  it("verifies the local code and removes the setup key after success", async () => {
    const user = userEvent.setup()
    const verify = vi.fn()
    render(<TwoFactorSetup setupKey="EXAMPLEKEY" onVerify={verify} />)
    expect(screen.getByText("EXAMPLEKEY")).toBeVisible()
    await user.type(screen.getByRole("textbox", { name: "Verification code" }), "123456")
    await user.click(screen.getByRole("button", { name: "Verify code" }))
    expect(verify).toHaveBeenCalledExactlyOnceWith("123456")
    expect(await screen.findByRole("status")).toHaveTextContent("Two-factor authentication is enabled")
    expect(screen.queryByText("EXAMPLEKEY")).not.toBeInTheDocument()
  })

  it("loads default profile data and delegates the edited values", async () => {
    const user = userEvent.setup()
    const save = vi.fn()
    render(
      <ProfileSettings
        defaultValues={{ name: "Mila", email: "mila@example.com", bio: "Builder" }}
        onSave={save}
      />,
    )
    const name = screen.getByRole("textbox", { name: "Display name" })
    expect(name).toHaveValue("Mila")
    await user.clear(name)
    await user.type(name, "Mila Chen")
    await user.click(screen.getByRole("button", { name: "Save profile" }))
    expect(save).toHaveBeenCalledExactlyOnceWith({
      name: "Mila Chen",
      email: "mila@example.com",
      bio: "Builder",
    })
  })
})

describe("Account access", () => {
  it("shows inherited access while delegating editable grants", async () => {
    const change = vi.fn()
    render(
      <PermissionMatrix
        roles={[
          { id: "owner", label: "Owner" },
          { id: "editor", label: "Editor" },
        ]}
        permissions={[{ id: "billing", label: "Manage billing" }]}
        grants={[{ roleId: "owner", permissionId: "billing", allowed: true, locked: true }]}
        onChange={change}
      />,
    )
    const table = screen.getByRole("table", { name: "Permissions" })
    const owner = within(table).getByRole("checkbox", { name: "Owner: Manage billing" })
    expect(owner).toBeChecked()
    await userEvent.click(owner)
    expect(change).not.toHaveBeenCalled()
    await userEvent.click(within(table).getByRole("checkbox", { name: "Editor: Manage billing" }))
    expect(change).toHaveBeenCalledExactlyOnceWith("editor", "billing", true)
  })

  it("uses host invitation and copy actions and returns focus when closed", async () => {
    const user = userEvent.setup()
    const invite = vi.fn()
    const copy = vi.fn(async () => {})
    render(
      <ShareDialog
        resource="Quarterly brief"
        shareUrl="https://example.com/brief"
        onInvite={invite}
        copy={copy}
      />,
    )
    const trigger = screen.getByRole("button", { name: "Share" })
    await user.click(trigger)
    const dialog = screen.getByRole("dialog", { name: "Share Quarterly brief" })
    await user.type(within(dialog).getByRole("textbox", { name: "Invite by email" }), "mila@example.com")
    await user.click(within(dialog).getByRole("button", { name: "Send invitation" }))
    expect(invite).toHaveBeenCalledExactlyOnceWith({ email: "mila@example.com", role: "viewer" })
    await user.click(within(dialog).getByRole("button", { name: "Copy link" }))
    expect(copy).toHaveBeenCalledExactlyOnceWith("https://example.com/brief")
    await user.keyboard("{Escape}")
    expect(trigger).toHaveFocus()
  })
})

it("localizes account form chrome without discarding credential drafts or overriding host feedback", async () => {
  const user = userEvent.setup()
  const submit = vi.fn(async () => false)
  const { rerender } = render(
    <LimoLocaleProvider locale="en">
      <SignIn onSubmit={submit} />
    </LimoLocaleProvider>,
  )
  await user.type(screen.getByLabelText("Email"), "demo@example.test")
  await user.type(screen.getByLabelText("Password"), "raw-password")
  await user.click(screen.getByRole("button", { name: "Sign in" }))
  expect(await screen.findByText("Could not sign in. Check the details and try again.")).toBeVisible()
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <SignIn onSubmit={submit} />
    </LimoLocaleProvider>,
  )
  expect(screen.getByLabelText("电子邮箱")).toHaveValue("demo@example.test")
  expect(screen.getByLabelText("密码")).toHaveValue("raw-password")
  expect(screen.getByText("无法登录。请核对信息后重试。")).toBeVisible()
  expect(screen.getByRole("button", { name: "显示密码" })).toBeVisible()
  expect(submit).toHaveBeenCalledWith({ email: "demo@example.test", password: "raw-password" })
  rerender(
    <LimoLocaleProvider locale="zh-CN">
      <SignIn onSubmit={submit} failureMessage="Host failure" />
    </LimoLocaleProvider>,
  )
  expect(screen.getByText("Host failure")).toBeVisible()
})
