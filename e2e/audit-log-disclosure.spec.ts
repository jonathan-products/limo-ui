import { expect, test } from "@playwright/test"

test("keeps the audit disclosure on the first line in a narrow log", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/AuditLog")
  const summary = page.locator(".limo-audit-log summary").filter({ hasText: "Webhook updated" })
  await expect(summary).toBeVisible()
  await expect(summary).toHaveAccessibleName(/11:32 Webhook updated/)
  const details = summary.locator("..")

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    const position = await summary.evaluate((element) => {
      const timestamp = element.querySelector("time")!.getBoundingClientRect()
      const bounds = element.getBoundingClientRect()
      const line = parseFloat(getComputedStyle(element.querySelector("time")!).lineHeight)
      return { start: timestamp.left - bounds.left, top: timestamp.top - bounds.top, line }
    })
    expect(position.top).toBeLessThan(position.line / 2)
    expect(position.start).toBeGreaterThan(0)
  }

  const detail = page.getByText("Added the project.completed event.")
  await expect(detail).toBeHidden()
  await expect(details).not.toHaveAttribute("open", "")
  await summary.press("Enter")
  await expect(details).toHaveAttribute("open", "")
  await expect(detail).toBeVisible()
  await expect(summary).toBeFocused()
  await expect(summary).toHaveCSS("outline-style", "solid")
  await summary.press("Space")
  await expect(detail).toBeHidden()
  await summary.click()
  await expect(detail).toBeVisible()
  // A host can supply its own disclosure in the event detail.
  await details.locator(".limo-audit-detail").evaluate((container) => {
    const nested = document.createElement("details")
    const label = document.createElement("summary")
    label.textContent = "Payload"
    nested.append(label, "Updated")
    container.append(nested)
  })
  const nested = details.locator(".limo-audit-detail summary")
  await expect(nested).toHaveCSS("display", "list-item")
  await nested.press("Enter")
  await expect(nested.locator("..")).toHaveAttribute("open", "")
  await expect(page.getByText("Key revoked")).toBeVisible()
})
