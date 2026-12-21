import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("keeps the segmented keyboard controls and selection clear in both themes at phone width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await page.goto("/#/components/Segmented")
  const group = page.getByRole("radiogroup", { name: "Reading density" })
  const compact = group.getByRole("radio", { name: "Compact" })
  const disabled = group.getByRole("radio", { name: "Automatic" })
  const comfortable = group.getByRole("radio", { name: "Comfortable reading" })
  const segment = comfortable.locator("..")
  const check = segment.locator(".limo-segmented-check")

  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", theme)
    await expect(compact).toBeChecked()
    await expect(disabled).toHaveAttribute("aria-disabled", "true")
    await compact.focus()
    await page.keyboard.press("ArrowRight")
    await expect(comfortable).toBeFocused()
    await expect(comfortable).toBeChecked()
    await expect(segment).toHaveCSS("outline-style", "solid")
    await expect(check).toHaveCSS("opacity", "1")
    await expect(check).toHaveCSS("transition-duration", "0s")
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
    const labelFits = await segment
      .locator(".limo-segmented-label > span")
      .evaluate((element) => element.clientWidth > 0 && element.scrollWidth <= element.clientWidth)
    expect(labelFits).toBe(true)

    const { violations } = await new AxeBuilder({ page })
      .include(".limo-segmented")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

    await compact.click()
    await expect(compact).toBeChecked()
    await expect(check).toHaveCSS("opacity", "0")
  }
})

test("follows the visible direction of an inherited RTL layout", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto("/#/components/Segmented")
  // Keep these options on one row so this check isolates horizontal navigation.
  await page.locator(".detail-stage .preview").evaluate((preview) => {
    ;(preview as HTMLElement).style.setProperty("--demo-width", "640px")
  })
  const group = page.getByRole("radiogroup", { name: "Reading density" })
  const compact = group.getByRole("radio", { name: "Compact" })
  const comfortable = group.getByRole("radio", { name: "Comfortable reading" })
  const spacious = group.getByRole("radio", { name: "Spacious" })

  await page.locator("html").evaluate((html) => html.setAttribute("dir", "rtl"))
  await expect(group).toHaveCSS("direction", "rtl")
  // The preview can move vertically between frames. Compare both radios in one layout pass.
  const [middle, left] = await comfortable.or(spacious).evaluateAll((radios) =>
    radios.map((radio) => {
      const { x, y } = radio.getBoundingClientRect()
      return { x, y }
    }),
  )
  expect(left.y).toBe(middle.y)
  expect(left.x).toBeLessThan(middle.x)
  await comfortable.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(spacious).toBeFocused()
  await expect(spacious).toBeChecked()
  await page.keyboard.press("ArrowRight")
  await expect(comfortable).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(compact).toBeFocused()
  await expect(compact).toBeChecked()
  await page.keyboard.press("ArrowDown")
  await expect(comfortable).toBeFocused()
  await page.keyboard.press("ArrowUp")
  await expect(compact).toBeFocused()

  await page.locator("html").evaluate((html) => html.setAttribute("dir", "ltr"))
  await expect(group).toHaveCSS("direction", "ltr")
  await page.keyboard.press("ArrowRight")
  await expect(comfortable).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await expect(spacious).toBeFocused()
})
