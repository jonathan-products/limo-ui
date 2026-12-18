import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("keeps one column visible on a phone and preserves a selection when cancelled", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Cascader")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const trigger = page.getByRole("button", { name: /^Destination:/ })
  const popup = page.getByRole("dialog", { name: "Destination" })
  const getOption = (name: string) => popup.getByRole("button", { name, exact: true })
  await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
  await trigger.focus()
  await trigger.press("Enter")
  await expect(getOption("Europe")).toBeFocused()
  await expect(popup).toHaveCSS("transition-duration", "0s")
  await expect(popup.locator(".limo-cascader-column:visible")).toHaveCount(1)

  await page.keyboard.press("ArrowRight")
  await expect(getOption("Germany")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(getOption("Hamburg")).toBeFocused()
  await expect(getOption("Berlin")).toBeDisabled()
  await expect(popup.locator(".limo-cascader-column:visible")).toHaveCount(1)
  const bounds = await popup.boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-cascader-popover")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  await getOption("Back to Europe").click()
  await expect(getOption("Germany")).toBeFocused()
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowDown")
  await expect(getOption("Munich")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(popup).toBeHidden()
  await expect(trigger).toHaveText("Europe / Germany / Munich")
  await expect(trigger).toBeFocused()

  await trigger.press("Enter")
  await expect(getOption("Munich")).toBeFocused()
  const selectedColumn = popup.locator("[data-active-column]")
  await expect(selectedColumn).toHaveAttribute("data-limo-row-selection", /^(move|resize)$/)
  expect(
    await selectedColumn.evaluate((column) => getComputedStyle(column, "::before").transitionDuration),
  ).toBe("0s")
  await page.keyboard.press("ArrowLeft")
  await expect(getOption("Germany")).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(trigger).toHaveText("Europe / Germany / Munich")
  await expect(trigger).toBeFocused()
})

test("shows multiple columns on desktop and takes the visually forward arrow in RTL", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/Cascader")
  await page.locator("html").evaluate((html) => html.setAttribute("dir", "rtl"))
  const trigger = page.getByRole("button", { name: /^Destination:/ })
  const popup = page.getByRole("dialog", { name: "Destination" })
  const option = (name: string) => popup.getByRole("button", { name, exact: true })
  await trigger.click()
  await expect(option("Europe")).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  await expect(option("Germany")).toBeFocused()
  await page.keyboard.press("ArrowLeft")
  await expect(option("Hamburg")).toBeFocused()
  const columns = popup.locator(".limo-cascader-column:visible")
  await expect(columns).toHaveCount(3)
  const first = await columns.nth(0).boundingBox()
  const third = await columns.nth(2).boundingBox()
  expect(third!.x).toBeLessThan(first!.x)
  await page.keyboard.press("ArrowRight")
  await expect(option("Germany")).toBeFocused()
  await expect(columns).toHaveCount(2)
  const rootColumn = columns.first()
  await expect(rootColumn).toHaveAttribute("data-limo-row-selection", /^(move|resize)$/)
  await expect(rootColumn.locator('[aria-current="true"]')).toHaveText("Europe")
  await rootColumn.evaluate((column) => {
    column.addEventListener("transitionrun", (event) => {
      if (
        event instanceof TransitionEvent &&
        event.pseudoElement === "::before" &&
        event.propertyName === "transform"
      ) {
        column.setAttribute("data-marker-moved", "true")
      }
    })
  })
  await option("Americas").focus()
  await page.keyboard.press("Enter")
  await expect(option("Canada")).toBeFocused()
  await expect(option("Canada")).toHaveCSS("outline-style", "solid")
  await expect(rootColumn.locator('[aria-current="true"]')).toHaveText("Americas")
  await expect(rootColumn).toHaveAttribute("data-marker-moved", "true")
  await expect
    .poll(() =>
      rootColumn.evaluate((column) => {
        const selected = column.querySelector<HTMLElement>('[aria-current="true"]')!
        const marker = new DOMMatrixReadOnly(getComputedStyle(column, "::before").transform)
        return Math.abs(marker.m42 - selected.offsetTop)
      }),
    )
    .toBeLessThan(1)
  await expect(trigger).toHaveText("Choose a destination")
})

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`recovers focus when a previously focused column becomes hidden (${reducedMotion})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1100, height: 900 })
    await page.emulateMedia({ reducedMotion })
    await page.goto("/#/components/Cascader")
    const trigger = page.getByRole("button", { name: /^Destination:/ })
    const popup = page.getByRole("dialog", { name: "Destination" })
    const option = (name: string) => popup.getByRole("button", { name, exact: true })
    await trigger.press("Enter")
    await expect(option("Europe")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(option("Germany")).toBeFocused()
    await page.keyboard.press("Shift+Tab")
    await expect(option("Americas")).toBeFocused()

    await page.setViewportSize({ width: 320, height: 900 })
    await expect(popup.locator(".limo-cascader-column:visible")).toHaveCount(1)
    await expect(option("Germany")).toBeFocused()
    await expect(option("Germany")).toHaveCSS("outline-style", "solid")
    await page.keyboard.press("ArrowDown")
    await expect(option("France")).toBeFocused()
    await page.setViewportSize({ width: 1100, height: 900 })
    await expect(popup.locator(".limo-cascader-column:visible")).toHaveCount(2)
    await expect(option("France")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveText("Choose a destination")
  })
}
