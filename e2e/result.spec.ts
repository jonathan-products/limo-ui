import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("shows an accessible outcome and supports keyboard retry in light and dark at 320px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 850 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Result")
  const result = page.locator(".limo-result")
  const retry = result.getByRole("button", { name: "Retry export" })
  const mark = result.locator(".limo-result-mark svg")
  for (const theme of ["light", "dark"]) {
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", theme)
    await expect(result.getByRole("heading", { name: "Export stopped" })).toBeVisible()
    await expect(result.getByText("Error", { exact: true })).toBeVisible()
    await expect(mark).toHaveCSS("animation-name", "none")
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-result")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map((violation) => [violation.id, violation.nodes.map((node) => node.html)])).toEqual(
      [],
    )
    await retry.focus()
    await retry.press("Enter")
    await expect(result.getByRole("heading", { name: "Export ready" })).toBeVisible()
    await expect(result.getByText("Success", { exact: true })).toBeVisible()
    await expect(result.getByRole("button", { name: "Reset example" })).toBeFocused()
    if (theme === "light") {
      await result.getByRole("button", { name: "Reset example" }).press("Enter")
      await page.getByRole("button", { name: "Switch to dark theme" }).click()
    }
  }
})

test("wraps a long Result action inside its button at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 850 })
  await page.goto("/#/components/Result")
  await page.getByRole("combobox", { name: "Example outcome" }).click()
  await page.getByRole("option", { name: "Warning outcome" }).click()
  const action = page.getByRole("button", {
    name: "Retry exporting the files skipped in the original workspace export",
  })
  await expect(action).toBeVisible()
  const bounds = await action.evaluate((button) => {
    const range = document.createRange()
    range.selectNodeContents(button)
    const label = range.getBoundingClientRect()
    const control = button.getBoundingClientRect()
    const actions = button.parentElement!.getBoundingClientRect()
    return { label: label.toJSON(), control: control.toJSON(), actions: actions.toJSON() }
  })
  expect(bounds.label.left).toBeGreaterThanOrEqual(bounds.control.left)
  expect(bounds.label.right).toBeLessThanOrEqual(bounds.control.right)
  expect(bounds.control.right).toBeLessThanOrEqual(bounds.actions.right)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
