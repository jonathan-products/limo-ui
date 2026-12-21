import { expect, test } from "@playwright/test"

test("EvaluationResults keeps status words on one line while descriptions wrap", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/EvaluationResults")
  const panel = page.locator('[data-component="EvaluationResults"] .limo-ops-panel')
  const rows = panel.getByRole("listitem")
  await expect(rows).toHaveCount(3)

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 820 })
    const badges = await rows.locator(".limo-badge").evaluateAll((nodes) =>
      nodes.map((node) => {
        const range = document.createRange()
        range.selectNodeContents(node)
        const row = node.parentElement!
        return { lines: range.getClientRects().length, overflow: row.scrollWidth - row.clientWidth }
      }),
    )
    expect(badges.map(({ lines }) => lines)).toEqual([1, 1, 1])
    expect(badges.every(({ overflow }) => overflow <= 1)).toBe(true)
  }

  const failedOnly = panel.getByRole("checkbox", { name: "Show failed cases only" })
  await failedOnly.press("Space")
  await expect(failedOnly).toBeFocused()
  await expect(rows).toHaveCount(1)
  await expect(rows.first()).toContainText("Citation completeness")
})
