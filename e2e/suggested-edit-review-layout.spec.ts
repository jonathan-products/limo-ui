import { expect, test } from "@playwright/test"

test("SuggestedEditReview keeps diff headers on one line inside a keyboard-scrollable diff", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/SuggestedEditReview")
  const diff = page.locator(".limo-diff-wrapper")
  const headers = diff.getByRole("columnheader")
  await expect(headers).toHaveText(["Old", "New", "Content"])

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 820 })
    const lineCounts = await headers.evaluateAll((nodes) =>
      nodes.map((node) => {
        const range = document.createRange()
        range.selectNodeContents(node)
        return range.getClientRects().length
      }),
    )
    expect(lineCounts).toEqual([1, 1, 1])
  }

  // Force overflow without changing the line-number columns or the review state.
  await page.addStyleTag({ content: ".limo-diff-table td:last-child { min-inline-size: 40rem }" })
  await diff.press("ArrowRight")
  await expect(diff).toBeFocused()
  await expect.poll(() => diff.evaluate((region) => region.scrollLeft)).toBeGreaterThan(0)
})
