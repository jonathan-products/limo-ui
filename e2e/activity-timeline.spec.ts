import { expect, test } from "@playwright/test"

test("keeps timeline markers inside the list in both directions", async ({ page }) => {
  await page.goto("/#/components/ActivityTimeline")
  const timeline = page.locator(".limo-activity-timeline")
  await expect(timeline.getByRole("listitem")).toHaveCount(3)
  await expect(timeline.getByText("Avery requested a review")).toBeVisible()

  for (const { width, direction, theme } of [
    { width: 1280, direction: "ltr", theme: "light" },
    { width: 390, direction: "rtl", theme: "dark" },
  ]) {
    await page.setViewportSize({ width, height: 800 })
    await page.locator("html").evaluate((html, dir) => html.setAttribute("dir", dir), direction)
    if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click()

    const markers = await timeline.evaluate((list) => {
      const bounds = list.getBoundingClientRect()
      const rtl = getComputedStyle(list).direction === "rtl"
      return Array.from(list.children, (item) => {
        const rect = item.getBoundingClientRect()
        const dot = getComputedStyle(item, "::before")
        const start =
          (rtl ? bounds.right - rect.right : rect.left - bounds.left) + parseFloat(dot.insetInlineStart)
        return { start, size: parseFloat(dot.inlineSize) }
      })
    })
    for (const marker of markers) {
      expect(marker.start).toBeGreaterThanOrEqual(0)
      expect(marker.size).toBe(7)
    }
  }
})
