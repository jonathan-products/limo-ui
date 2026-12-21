import { expect, test } from "@playwright/test"

test("ConversationHistory keeps trailing details inset through selection and RTL", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ConversationHistory")
  const history = page.locator(".limo-conversation-history")
  const details = history.locator("li > span")
  const clearances = () =>
    details.evaluateAll((nodes) =>
      nodes.map((node) => {
        const row = node.parentElement!
        const rowBox = row.getBoundingClientRect()
        const detailBox = node.getBoundingClientRect()
        return getComputedStyle(row).direction === "rtl"
          ? detailBox.left - rowBox.left
          : rowBox.right - detailBox.right
      }),
    )

  await expect(details).toHaveCount(3)
  for (const gap of await clearances()) expect(gap).toBeGreaterThan(4)
  const initial = await clearances()
  const next = history.getByRole("button").nth(1)
  await next.press("Enter")
  await expect(next).toBeFocused()
  await expect(next).toHaveAttribute("aria-current", "true")
  expect(await clearances()).toEqual(initial)

  await page.setViewportSize({ width: 390, height: 820 })
  await history.evaluate((list) => list.setAttribute("dir", "rtl"))
  for (const gap of await clearances()) expect(gap).toBeGreaterThan(4)

  // Exercise the compact layout with caller-provided text that has no break opportunities.
  const compactRow = history.locator("li").first()
  const overflow = await compactRow.evaluate((row) => {
    row.parentElement!.style.inlineSize = "224px"
    row.querySelector("button")!.textContent = "LongTitle".repeat(10)
    row.querySelector("span")!.textContent = "UnbrokenDetail".repeat(10)
    return row.scrollWidth - row.clientWidth
  })
  expect(overflow).toBe(0)
  expect((await clearances())[0]).toBeGreaterThan(4)
})
