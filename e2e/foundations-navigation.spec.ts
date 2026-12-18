import { expect, test } from "@playwright/test"

test("confirms a deliberate slide and keeps tap and keyboard confirmation available", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/SlideToConfirm")
  const handle = page.getByRole("button", { name: "Slide to archive" })
  const track = handle.locator("..")
  const bounds = (await track.boundingBox())!
  const thumb = (await handle.boundingBox())!
  const start = thumb.x + thumb.width / 2
  const y = thumb.y + thumb.height / 2
  await page.mouse.move(start, y)
  await page.mouse.down()
  await page.mouse.move(start + 25, y, { steps: 4 })
  await page.mouse.up()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByText("Sample: Sprint notes")).toBeVisible()

  await page.mouse.move(start, y)
  await page.mouse.down()
  await page.mouse.move(bounds.x + bounds.width - thumb.width / 2, y, { steps: 8 })
  await page.mouse.up()
  await expect(page.getByText("Samples archived: 1")).toBeVisible()

  await handle.click()
  const dialog = page.getByRole("dialog", { name: "Archive this sample?" })
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(handle).toBeFocused()

  await handle.press("Space")
  await dialog.getByRole("button", { name: "Archive", exact: true }).press("Enter")
  await expect(page.getByText("Samples archived: 2")).toBeVisible()
})

test("tracks heading visibility without steering keyboard focus", async ({ page }) => {
  await page.goto("/#/components/FloatingTableOfContents")
  const article = page.getByRole("region", { name: "Sample article" })
  const overview = article.getByRole("link", { name: "Overview" })
  const history = article.getByRole("link", { name: "History" })
  await expect(overview).toHaveAttribute("aria-current", "location")
  await overview.focus()
  await article.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect(history).toHaveAttribute("aria-current", "location")
  await expect(overview).toBeFocused()
  await history.click()
  await expect(article.getByRole("heading", { name: "History" })).toBeFocused()
  await expect(page).toHaveURL(/#\/components\/FloatingTableOfContents$/)
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  for (const [component, name] of [
    ["SlideToConfirm", "Slide to archive"],
    ["PasswordField", "Show password"],
    ["SearchField", "Clear search"],
  ]) {
    test(`${component} stays centered during press with motion ${reducedMotion}`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 })
      await page.emulateMedia({ reducedMotion })
      await page.goto(`/#/components/${component}`)
      if (component === "SearchField")
        await page.getByRole("searchbox", { name: "Filter topics" }).fill("color")
      const handle = page.getByRole("button", { name })
      await handle.scrollIntoViewIfNeeded()
      const offset = () =>
        handle.evaluate(async (button) => {
          await Promise.all(button.getAnimations().map((animation) => animation.finished))
          const rect = button.getBoundingClientRect()
          const track = button.parentElement!.getBoundingClientRect()
          return Math.abs(rect.top + rect.height / 2 - (track.top + track.height / 2))
        })
      expect(await offset()).toBeLessThanOrEqual(1)
      const rect = (await handle.boundingBox())!
      const x = rect.x + rect.width / 2
      const y = rect.y + rect.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      expect(await offset()).toBeLessThanOrEqual(1)
      if (component === "SlideToConfirm") {
        await page.mouse.move(x + 65, y, { steps: 4 })
        expect(await offset()).toBeLessThanOrEqual(1)
      }
      await page.mouse.up()
    })
  }
}
