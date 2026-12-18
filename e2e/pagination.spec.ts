import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("pages through results by keyboard on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Pagination")

  const pager = page.getByRole("navigation", { name: "Invoices pagination" })
  const status = page.locator('[data-component="Pagination"]').getByRole("status")
  await expect(status).toHaveText("Invoices 21–30 of 120")
  await pager.getByRole("button", { name: "Page 5", exact: true }).focus()
  await page.keyboard.press("Enter")
  await expect(pager.getByRole("button", { name: "Page 5" })).toHaveAttribute("aria-current", "page")
  await expect(pager.getByRole("button", { name: "Page 5" })).toBeFocused()
  await expect(status).toHaveText("Invoices 41–50 of 120")

  const next = pager.getByRole("button", { name: "Next page" })
  await next.focus()
  await page.keyboard.press("Space")
  await expect(next).toBeFocused()
  await expect(status).toHaveText("Invoices 51–60 of 120")

  await pager.getByRole("button", { name: "Page 12", exact: true }).click()
  const previous = pager.getByRole("button", { name: "Previous page" })
  await previous.click()
  await next.focus()
  await page.keyboard.press("Enter")
  await expect(next).toHaveAttribute("aria-disabled", "true")
  await expect(next).toBeFocused()
  await expect(status).toHaveText("Invoices 111–120 of 120")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", theme)
    const { violations } = await new AxeBuilder({ page })
      .include('[data-component="Pagination"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(
      violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)]),
      theme,
    ).toEqual([])
  }
})
