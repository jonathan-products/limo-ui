import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("calibrates the confidence split across themes, widths and input modes", async ({ page }) => {
  await page.goto("/#/components/ConfidenceGate")
  const gate = page.locator(".limo-confidence-gate")
  const slider = gate.getByRole("slider", { name: "Confidence threshold" })
  await expect(slider).toHaveValue("0.75")
  await expect(gate.getByText("Auto-run").first()).toBeVisible()
  await slider.focus()
  await expect(slider).toBeFocused()
  await expect(gate.locator(".limo-confidence-plot")).toHaveCSS("outline-style", "solid")
  await slider.press("Shift+ArrowLeft")
  await expect(slider).toHaveValue("0.7")
  await gate.getByRole("button", { name: "Strict" }).click()
  await expect(slider).toHaveValue("0.9")
  await gate.getByRole("button", { name: /Change plan/ }).click()
  await expect(gate.getByRole("status", { name: "Selected decision" })).toContainText("Change plan")
  await page.getByRole("button", { name: "Empty" }).click()
  await expect(gate.getByRole("heading", { name: "No scored decisions" })).toBeVisible()
  await page.getByRole("button", { name: "Disabled" }).click()
  await expect(slider).toBeDisabled()
  await page.getByRole("button", { name: "Ready" }).click()
  await expect(slider).toBeEnabled()

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: width === 390 ? "reduce" : "no-preference" })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (width === 390) {
      await expect(gate.locator(".limo-confidence-handle")).toHaveCSS("transition-duration", "0s")
    }
  }

  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-confidence-gate")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id }) => id)).toEqual([])
})
