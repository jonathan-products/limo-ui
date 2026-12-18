import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("inspects and filters an accessible run trace at mobile and desktop sizes", async ({ page }) => {
  await page.goto("/#/components/RunTrace")
  await page.emulateMedia({ reducedMotion: "reduce" })
  const trace = page.getByRole("region", { name: "Release readiness" })
  const details = trace.getByRole("region", { name: "Span details" })
  for (const width of [320, 1080]) {
    await page.setViewportSize({ width, height: 900 })
    const filter = trace.getByRole("searchbox", { name: "Filter spans" })
    await filter.fill("")
    await filter.press("Tab")
    await page.keyboard.press("Home")
    await expect(trace.getByRole("button", { name: "Review release Complete" })).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(details).toContainText("Load release notes")
    await filter.fill("error")
    await expect(trace.getByRole("list")).toContainText("Verify assets")
    await expect(trace.getByRole("button", { name: "Load release notes Complete" })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(
      await trace
        .locator(".limo-trace-row")
        .first()
        .evaluate((row) => getComputedStyle(row).transitionDuration),
    ).toBe("0s")
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-trace")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map((violation) => [violation.id, violation.nodes.map((node) => node.html)])).toEqual(
      [],
    )
  }
})
