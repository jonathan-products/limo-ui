import { expect, test } from "@playwright/test"

test("opens and dismisses a source preview from its keyboard trigger", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto("/#/components/SourcePreview")
  const trigger = page.getByRole("button", { name: "Preview Run Trace reference" })
  await trigger.press("Enter")
  const dialog = page.getByRole("dialog", { name: "Run Trace reference" })
  await expect(dialog.getByRole("link", { name: "Open source" })).toHaveAttribute(
    "href",
    "#/components/RunTrace",
  )
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
})

test("keeps image space identical during generation and load in reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/GeneratedImageReveal")
  const frame = page.locator(".limo-generated-reveal")
  await expect(frame).toHaveAttribute("data-loaded", "")
  const baseline = await frame.boundingBox()
  await page.getByRole("button", { name: "Replay reveal" }).click()
  await expect(frame.getByRole("status")).toHaveText("Generating image")
  const pending = await frame.boundingBox()
  expect(pending?.height).toBe(baseline?.height)
  expect(pending?.width).toBe(baseline?.width)
  await expect(frame).toHaveAttribute("data-loaded", "")
  await expect(frame.getByRole("img")).toHaveCSS("animation-name", "none")
  expect((await frame.boundingBox())?.height).toBe(baseline?.height)
})
