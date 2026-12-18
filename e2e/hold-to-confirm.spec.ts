import { expect, test } from "@playwright/test"

test.use({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true })

test("requires a deliberate touch hold or an explicit keyboard confirmation", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/HoldToConfirm")
  const button = page.getByRole("button", { name: "Hold to remove" })
  const status = page.getByText("Sample draft: Meeting notes")
  await button.tap()
  await expect(button).toHaveAttribute("data-hold", "idle")
  await expect(status).toBeVisible()

  const bounds = (await button.boundingBox())!
  const touch = await context.newCDPSession(page)
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }],
  })
  await expect(button).toHaveAttribute("data-hold", "holding")
  await expect(button.locator(".limo-hold-confirm-fill")).toHaveCSS("transition-duration", "0s")
  await expect(button).toHaveAttribute("data-hold", "ready")
  await expect(status).toBeVisible()
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await expect(page.getByText("Drafts removed: 1.")).toBeVisible()

  await button.focus()
  await button.press("Space")
  const dialog = page.getByRole("dialog", { name: "Remove the sample draft?" })
  await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(dialog).not.toBeVisible()
  await expect(button).toBeFocused()
  await button.press("Enter")
  await dialog.getByRole("button", { name: "Remove draft", exact: true }).press("Enter")
  await expect(page.getByText("Drafts removed: 2.")).toBeVisible()
  await expect(dialog).not.toBeVisible()
})
