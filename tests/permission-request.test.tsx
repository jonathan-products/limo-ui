import { act, fireEvent, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  PermissionRequest,
  type PermissionAllowAction,
  type PermissionOutcome,
  type PermissionRequestProps,
  type PermissionScope,
} from "@limo-ui/react"

const impacts = [
  "Push 3 commits to main",
  "Update CHANGELOG.md",
  "Create tag v0.2.0",
  "Notify the release channel",
  "Open a GitHub release",
]

const request = {
  agent: "Coder",
  title: "Push commits to main",
  target: "jonathan-products/limo-ui · main",
  reason: "The release branch is ready and CI is green.",
  risk: "high",
  impacts,
} satisfies Partial<PermissionRequestProps>

function renderRequest(props: Partial<PermissionRequestProps> = {}) {
  const onAllow = props.onAllow ?? vi.fn()
  const onDeny = props.onDeny ?? vi.fn()
  return {
    onAllow,
    onDeny,
    ...render(<PermissionRequest {...request} onAllow={onAllow} onDeny={onDeny} {...props} />),
  }
}

describe("PermissionRequest", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it("presents the pending request with agent, target, risk, reason and expandable impacts", async () => {
    const user = userEvent.setup()
    renderRequest()

    const region = screen.getByRole("region", { name: "Push commits to main" })
    expect(region).toBeVisible()
    expect(within(region).getByText("Coder")).toBeVisible()
    expect(within(region).getByText("jonathan-products/limo-ui · main")).toBeVisible()
    expect(within(region).getByText("High risk")).toBeVisible()
    expect(within(region).getByText("The release branch is ready and CI is green.")).toBeVisible()
    expect(within(region).getByText("Push 3 commits to main")).toBeVisible()
    expect(within(region).getByText("Update CHANGELOG.md")).toBeVisible()
    expect(within(region).getByText("Create tag v0.2.0")).toBeVisible()
    expect(within(region).queryByText("Notify the release channel")).toBeNull()

    const more = within(region).getByRole("button", { name: "+2 more" })
    expect(more).toHaveAttribute("aria-expanded", "false")
    await user.click(more)
    expect(more).toHaveAttribute("aria-expanded", "true")
    expect(within(region).getByText("Notify the release channel")).toBeVisible()
    expect(within(region).getByText("Open a GitHub release")).toBeVisible()
  })

  it("omits the impact preview when no impacts are supplied", () => {
    renderRequest({ impacts: [] })
    expect(screen.queryByRole("button", { name: /\+\d+ more/ })).toBeNull()
    expect(screen.queryByText("What will happen")).toBeNull()
  })

  it("retains the granted state on a failed revocation and can retry revoking", async () => {
    const user = userEvent.setup()
    const onRevoke = vi
      .fn<() => PermissionOutcome>()
      .mockReturnValueOnce({ error: "Revocation unavailable" })
      .mockReturnValueOnce(undefined)
    renderRequest({ onRevoke })
    await user.click(screen.getByRole("button", { name: "Allow once" }))
    await user.click(screen.getByRole("button", { name: "Revoke" }))
    expect(screen.getByRole("alert")).toHaveTextContent("Revocation unavailable")
    expect(screen.getByRole("status")).toHaveTextContent("Allowed")
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRevoke).toHaveBeenCalledTimes(2)
    expect(screen.getByRole("status")).toHaveTextContent("Revoked")
  })

  it("delegates a host error to onRetry without starting a grant", async () => {
    const onRetry = vi.fn()
    const { onAllow } = renderRequest({ error: "Network unavailable", onRetry })
    await userEvent.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledOnce()
    expect(onAllow).not.toHaveBeenCalled()
  })

  it("does not retry a persistent grant after the risk or available scope changes", async () => {
    const user = userEvent.setup()
    const onAllow = vi.fn(() => ({ error: "Permission unavailable" }))
    const { rerender } = render(<PermissionRequest {...request} onAllow={onAllow} />)
    await user.click(screen.getByRole("radio", { name: "Always" }))
    await user.click(screen.getByRole("button", { name: "Allow always" }))
    expect(onAllow).toHaveBeenCalledOnce()
    expect(screen.getByRole("button", { name: "Retry" })).toBeVisible()

    rerender(<PermissionRequest {...request} risk="destructive" onAllow={onAllow} />)
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull()
    expect(onAllow).toHaveBeenCalledOnce()
    expect(screen.getByRole("button", { name: "Allow once" })).toBeVisible()
  })

  it.each([
    { risk: "destructive" },
    { scopes: [{ id: "once", label: "Once" }] },
    {
      scopes: [
        { id: "once", label: "Once" },
        { id: "always", label: "Always", durationMs: 60000 },
      ],
    },
  ] satisfies Partial<PermissionRequestProps>[])(
    "cancels an in-flight grant when its original scope is invalidated by %j",
    async (updatedPolicy) => {
      const user = userEvent.setup()
      let finish!: (result: PermissionOutcome) => void
      const pendingGrant = new Promise<PermissionOutcome>((resolve) => { finish = resolve })
      const onAllow = vi
        .fn<(scope: PermissionScope, action: PermissionAllowAction) => Promise<PermissionOutcome>>()
        .mockReturnValueOnce(pendingGrant)
        .mockResolvedValueOnce(undefined)
      const { rerender } = render(<PermissionRequest {...request} onAllow={onAllow} />)
      await user.click(screen.getByRole("radio", { name: "Always" }))
      await user.click(screen.getByRole("button", { name: "Allow always" }))
      const signal = onAllow.mock.calls[0][1].signal

      rerender(<PermissionRequest {...request} {...updatedPolicy} onAllow={onAllow} />)
      expect(signal.aborted).toBe(true)
      expect(screen.getByRole("status")).not.toHaveTextContent("Allowed")
      await user.click(screen.getByRole("radio", { name: "Once" }))
      await user.click(screen.getByRole("button", { name: "Allow once" }))
      expect(screen.getByRole("status")).toHaveTextContent("Allowed")
      expect(screen.getByRole("status")).toHaveTextContent("Once")

      await act(async () => finish({ error: "Old request failed" }))
      expect(screen.getByRole("status")).toHaveTextContent("Once")
      expect(screen.queryByRole("alert")).toBeNull()
      expect(onAllow).toHaveBeenCalledTimes(2)
    },
  )

  it("shows a host-provided elapsed deadline as expired and announces expiration once", async () => {
    vi.useFakeTimers()
    const deadline = Date.now() + 2000
    const onExpire = vi.fn()
    renderRequest({ status: "granted", expiresAt: deadline, onExpire, onRevoke: vi.fn() })
    expect(screen.getByRole("status")).toHaveTextContent("Allowed")
    await act(async () => vi.advanceTimersByTimeAsync(2000))
    expect(screen.getByRole("status")).toHaveTextContent("Expired")
    expect(screen.queryByRole("button", { name: "Revoke" })).toBeNull()
    await act(async () => vi.advanceTimersByTimeAsync(1000))
    expect(onExpire).toHaveBeenCalledOnce()
  })

  it("hydrates a timed grant even when time passes between server and client renders", async () => {
    vi.useFakeTimers()
    const expiresAt = Date.now() + 3000
    const view = <PermissionRequest {...request} status="granted" expiresAt={expiresAt} />
    const container = document.createElement("div")
    container.innerHTML = renderToString(view)
    document.body.append(container)
    vi.setSystemTime(Date.now() + 2000)
    const onRecoverableError = vi.fn()
    let root: Root | undefined
    try {
      await act(async () => {
        root = hydrateRoot(container, view, { onRecoverableError })
      })
      expect(onRecoverableError).not.toHaveBeenCalled()
      expect(within(container).getByText("0:01 remaining")).toBeVisible()
    } finally {
      await act(async () => {
        root?.unmount()
      })
      container.remove()
    }
  })

  it("excludes malformed timed scopes from grant choices", () => {
    renderRequest({
      scopes: [
        { id: "once", label: "Once" },
        { id: "bad", label: "Invalid duration", durationMs: Infinity },
      ],
    })
    expect(screen.queryByRole("radio", { name: "Invalid duration" })).toBeNull()
    expect(screen.getByRole("radio", { name: "Once" })).toBeChecked()
  })

  it("lets pointer and keyboard users choose a scope and passes it to onAllow", async () => {
    const user = userEvent.setup()
    const onAllow = vi.fn()
    renderRequest({ onAllow })

    const group = screen.getByRole("radiogroup", { name: "Grant duration" })
    const once = within(group).getByRole("radio", { name: "Once" })
    const hour = within(group).getByRole("radio", { name: "For 1 hour" })
    expect(once).toBeChecked()

    await user.click(hour)
    expect(hour).toBeChecked()

    once.focus()
    await user.keyboard("{ArrowRight}")
    expect(hour).toBeChecked()
    await user.keyboard("{ArrowRight}")
    expect(within(group).getByRole("radio", { name: "Always" })).toBeChecked()
    await user.keyboard("{ArrowLeft}")
    expect(hour).toBeChecked()

    await user.click(screen.getByRole("button", { name: "Allow for 1 hour" }))
    expect(onAllow).toHaveBeenCalledWith(
      expect.objectContaining({ id: "hour", label: "For 1 hour" }),
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    )
  })

  it("hides Always and styles Allow as destructive when risk is destructive", () => {
    renderRequest({ risk: "destructive", title: "Issue a refund" })
    const group = screen.getByRole("radiogroup", { name: "Grant duration" })
    expect(within(group).queryByRole("radio", { name: "Always" })).toBeNull()
    expect(within(group).getByRole("radio", { name: "Once" })).toBeVisible()
    expect(within(group).getByRole("radio", { name: "For 1 hour" })).toBeVisible()
    expect(screen.getByText("Destructive")).toBeVisible()
    expect(screen.getByRole("button", { name: "Allow once" })).toHaveAttribute("data-variant", "danger")
  })

  it("folds into a granted status line with the chosen scope, countdown and Revoke", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-23T12:00:00Z"))
    const onAllow = vi.fn()
    const onRevoke = vi.fn()
    renderRequest({ onAllow, onRevoke })

    fireEvent.click(screen.getByRole("radio", { name: "For 1 hour" }))
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Allow for 1 hour" }))
    })

    const status = screen.getByRole("status")
    expect(status).toHaveTextContent("Allowed")
    expect(status).toHaveTextContent("For 1 hour")
    expect(screen.getByText("1:00:00 remaining")).toBeVisible()
    expect(screen.queryByRole("radiogroup", { name: "Grant duration" })).toBeNull()
    expect(screen.getByRole("heading", { name: "Push commits to main" })).toHaveFocus()

    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByText("59:59 remaining")).toBeVisible()

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Revoke" }))
    })
    expect(onRevoke).toHaveBeenCalledOnce()
    expect(screen.getByRole("status")).toHaveTextContent("Revoked")
  })

  it("expires a timed grant when the remaining time reaches zero", async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-12-23T12:00:00Z"))
    const onExpire = vi.fn()
    renderRequest({
      onExpire,
      scopes: [{ id: "brief", label: "For 2 seconds", durationMs: 2000 }],
      defaultSelectedScope: "brief",
    })

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Allow for 2 seconds" }))
    })
    expect(screen.getByText("0:02 remaining")).toBeVisible()

    await act(async () => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByRole("status")).toHaveTextContent("Expired")
    expect(onExpire).toHaveBeenCalledOnce()
    expect(screen.queryByRole("button", { name: "Revoke" })).toBeNull()
  })

  it("keeps decisions single-flight while a grant is submitting", async () => {
    let finish!: () => void
    const pending = new Promise<void>((resolve) => {
      finish = resolve
    })
    const onAllow = vi.fn(() => pending)
    const onDeny = vi.fn()
    renderRequest({ onAllow, onDeny })

    const allow = screen.getByRole("button", { name: "Allow once" })
    const deny = screen.getByRole("button", { name: "Deny" })
    act(() => {
      allow.click()
      deny.click()
      allow.click()
    })

    expect(onAllow).toHaveBeenCalledOnce()
    expect(onDeny).not.toHaveBeenCalled()
    expect(allow).toHaveAttribute("aria-busy", "true")
    expect(deny).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByRole("status")).toHaveTextContent("Submitting grant…")

    await act(async () => finish())
    expect(screen.getByRole("status")).toHaveTextContent("Allowed")
  })

  it("preserves the selected scope after a failed grant and retries from the error banner", async () => {
    const user = userEvent.setup()
    const onAllow = vi
      .fn<(scope: PermissionScope, action: PermissionAllowAction) => Promise<PermissionOutcome>>()
      .mockRejectedValueOnce(new Error("Sensitive exception text"))
      .mockResolvedValueOnce({ error: "The grant service is offline." })
      .mockResolvedValueOnce(undefined)
    renderRequest({ onAllow })

    await user.click(screen.getByRole("radio", { name: "For 1 hour" }))
    await user.click(screen.getByRole("button", { name: "Allow for 1 hour" }))
    expect(screen.getByRole("alert")).toHaveTextContent("Unable to save the permission. Try again.")
    expect(screen.queryByText("Sensitive exception text")).toBeNull()
    expect(screen.getByRole("radio", { name: "For 1 hour" })).toBeChecked()

    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(screen.getByRole("alert")).toHaveTextContent("The grant service is offline.")
    expect(screen.getByRole("radio", { name: "For 1 hour" })).toBeChecked()

    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onAllow).toHaveBeenCalledTimes(3)
    expect(onAllow.mock.calls[2][0]).toEqual(expect.objectContaining({ id: "hour" }))
    expect(screen.queryByRole("alert")).toBeNull()
    expect(screen.getByRole("status")).toHaveTextContent("Allowed")
  })

  it("denies the request and can reset so the host can ask again", async () => {
    const user = userEvent.setup()
    const onDeny = vi.fn()
    const onReset = vi.fn()
    renderRequest({ onDeny, onReset })

    await user.click(screen.getByRole("button", { name: "Deny" }))
    expect(onDeny).toHaveBeenCalledOnce()
    expect(screen.getByRole("status")).toHaveTextContent("Denied")
    expect(screen.queryByRole("button", { name: "Allow once" })).toBeNull()

    await user.click(screen.getByRole("button", { name: "Reset" }))
    expect(onReset).toHaveBeenCalledOnce()
    expect(screen.getByRole("button", { name: "Allow once" })).toBeVisible()
    expect(screen.getByRole("radio", { name: "Once" })).toBeChecked()
  })

  it("honors a host-controlled status, selected scope, busy flag and error", async () => {
    const user = userEvent.setup()
    const onAllow = vi.fn()
    const onSelectedScopeChange = vi.fn()
    const props = {
      ...request,
      onAllow,
      onDeny: vi.fn(),
      selectedScope: "hour",
      onSelectedScopeChange,
    }
    const { rerender } = render(<PermissionRequest {...props} />)
    expect(screen.getByRole("radio", { name: "For 1 hour" })).toBeChecked()
    await user.click(screen.getByRole("radio", { name: "Once" }))
    expect(onSelectedScopeChange).toHaveBeenCalledWith("once")
    expect(screen.getByRole("radio", { name: "For 1 hour" })).toBeChecked()

    rerender(<PermissionRequest {...props} busy />)
    expect(screen.getByRole("radio", { name: "For 1 hour" })).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByRole("button", { name: "Allow for 1 hour" })).toHaveAttribute("aria-busy", "true")

    rerender(<PermissionRequest {...props} error="Quota exceeded." />)
    expect(screen.getByRole("alert")).toHaveTextContent("Quota exceeded.")
    expect(screen.getByRole("radio", { name: "For 1 hour" })).toBeChecked()

    rerender(
      <PermissionRequest
        {...props}
        status="granted"
        expiresAt={Date.now() + 15 * 60 * 1000}
        onRevoke={vi.fn()}
      />,
    )
    expect(screen.getByRole("status")).toHaveTextContent("Allowed")
    expect(screen.getByRole("status")).toHaveTextContent("For 1 hour")
    expect(screen.getByRole("button", { name: "Revoke" })).toBeVisible()
  })

  it("supports optional Always deny and Review details actions", async () => {
    const user = userEvent.setup()
    const onDeny = vi.fn()
    renderRequest({
      onDeny,
      alwaysDeny: true,
      details: <p>The agent cannot rewrite git history with this grant.</p>,
    })

    await user.click(screen.getByText("Review details"))
    expect(screen.getByText("The agent cannot rewrite git history with this grant.")).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Always deny" }))
    expect(onDeny).toHaveBeenCalledWith(expect.objectContaining({ always: true }))
    expect(screen.getByRole("status")).toHaveTextContent("Denied")
  })

  it("does not submit when disabled", async () => {
    const user = userEvent.setup()
    const onAllow = vi.fn()
    renderRequest({ onAllow, disabled: true })
    await user.click(screen.getByRole("button", { name: "Allow once" }))
    expect(onAllow).not.toHaveBeenCalled()
  })
})
