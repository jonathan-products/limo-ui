import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("links a validation error to the relevant input and recovers after correction", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/#/components/ErrorSummary")
  const example = page.locator('[data-component="ErrorSummary"]')
  const save = example.getByRole("button", { name: "Save label" })
  await save.click()
  const summary = example.getByRole("region", { name: "Check the following fields" })
  await expect(summary).toBeFocused()
  await summary.getByRole("link", { name: "Enter a label with at least three characters." }).click()
  const input = example.getByRole("textbox", { name: "Address label" })
  await expect(input).toBeFocused()
  await input.fill("Studio")
  await save.click()
  await expect(summary).toHaveCount(0)
  await expect(example.getByRole("status")).toHaveText("Label saved.")
})

test("adjusts both ends of a range independently by pointer and keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/RangeSlider")
  const scope = '[data-component="RangeSlider"]'
  const example = page.locator(scope)
  const min = example.getByRole("slider", { name: "Minimum price" })
  const max = example.getByRole("slider", { name: "Maximum price" })
  await expect(min).toHaveValue("40")
  await expect(max).toHaveValue("160")

  const [thumb, track] = await Promise.all([
    example.locator(".limo-slider-thumb").first().boundingBox(),
    example.locator(".limo-slider-track").boundingBox(),
  ])
  if (!thumb || !track) throw new Error("Range control is missing its thumb or track")
  const y = thumb.y + thumb.height / 2
  await page.mouse.move(thumb.x + thumb.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(track.x + track.width * 0.4, y, { steps: 8 })
  await page.mouse.up()
  await expect(min).toHaveValue("80")
  await expect(max).toHaveValue("160")

  await max.press("ArrowLeft")
  await expect(max).toHaveValue("155")
  await expect(min).toHaveValue("80")
  const { violations } = await new AxeBuilder({ page })
    .include(scope)
    .withTags(["wcag2a", "wcag2aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
