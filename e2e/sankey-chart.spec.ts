import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("keeps flow values and selection usable across themes and widths", async ({ page }) => {
  await page.goto("/#/components/SankeyChart")
  await page.emulateMedia({ reducedMotion: "reduce" })
  const chart = page.getByRole("region", { name: "Referral pipeline" })
  const partner = chart.getByRole("button", { name: "Partner referrals", exact: true })
  const summary = chart.getByRole("status")
  for (const width of [320, 1080]) {
    await page.setViewportSize({ width, height: 900 })
    await partner.focus()
    await partner.press("Enter")
    await expect(summary).toContainText("Partner referrals")
    const path = chart.locator('[data-link-id="organic-review"]')
    await expect(path).toHaveAttribute("data-muted", "")
    await expect(path).toHaveCSS("transition-duration", "0s")
    await partner.press("Escape")
    await expect(path).not.toHaveAttribute("data-muted")
    await chart.getByText("Flow values").click()
    const flow = chart.getByRole("button", { name: "Partner referrals → Review 80 referrals" })
    await flow.focus()
    await flow.press("Enter")
    await expect(summary).toContainText("80 referrals")
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-sankey")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map((violation) => [violation.id, violation.nodes.map((node) => node.html)])).toEqual(
      [],
    )
    await flow.press("Escape")
    await chart.getByText("Flow values").click()
    if (width === 320) await page.getByRole("button", { name: "Switch to dark theme" }).click()
  }
})
