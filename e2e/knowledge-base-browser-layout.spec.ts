import { expect, test } from "@playwright/test"

test("KnowledgeBaseBrowser buttons enclose their full descriptions", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/KnowledgeBaseBrowser")
  const browser = page.locator(".limo-knowledge-browser")
  const rows = browser.locator("li > button")
  await expect(rows).toHaveCount(3)

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 820 })
    const overflow = await rows.evaluateAll((buttons) =>
      buttons.map((button) => button.scrollHeight - button.clientHeight),
    )
    expect(overflow).toEqual([0, 0, 0])
  }

  const release = rows.filter({ hasText: "Release checklist" })
  await release.press("Enter")
  await expect(release).toBeFocused()
  await expect(page.getByRole("status").filter({ hasText: "Selected Release checklist" })).toBeVisible()
})
