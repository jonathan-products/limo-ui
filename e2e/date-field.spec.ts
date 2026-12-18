import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.use({ locale: "en-US" })

test("edits a calendar date by keyboard and validates the form at 320 px in dark mode", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await page.goto("/#/components/DateField")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const field = page.getByLabel("Dispatch date")
  const preview = page.getByRole("button", { name: "Preview date" })
  const output = page.getByRole("status").filter({ hasText: "Dispatch date:" })
  const error = page.locator(".detail-stage .preview .limo-field-error")
  await expect(field).toHaveValue("2028-02-29")
  await expect(field).toHaveCSS("color-scheme", "dark")
  await expect(field).toHaveAccessibleDescription("Choose a date in February or March 2028.")
  await field.focus()
  await page.keyboard.press("ArrowUp")
  await expect(field).toHaveValue("2028-03-29")
  await expect(field).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const inputTopInForm = () =>
    field.evaluate(
      (input: HTMLInputElement) =>
        input.getBoundingClientRect().top - input.form!.getBoundingClientRect().top,
    )
  const initialInputTop = await inputTopInForm()
  const bounds = await field.boundingBox()
  expect(bounds!.x).toBeGreaterThanOrEqual(0)
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
  const { violations } = await new AxeBuilder({ page })
    .include(".detail-stage .preview form")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  await field.fill("2028-04-01")
  await expect
    .poll(() => field.evaluate((input: HTMLInputElement) => input.validity.rangeOverflow))
    .toBe(true)
  await preview.click()
  await expect(output).toHaveCount(0)
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await expect(error).toBeVisible()
  const invalidBounds = await field.boundingBox()
  // The Gallery centers its entire preview. Test the input anchor within the form.
  expect(await inputTopInForm()).toBeCloseTo(initialInputTop)
  expect(invalidBounds!.height).toBeCloseTo(bounds!.height)

  await field.fill("")
  await preview.click()
  await expect(output).toHaveCount(0)
  await expect
    .poll(() => field.evaluate((input: HTMLInputElement) => input.validity.valueMissing))
    .toBe(true)

  await field.fill("2028-03-31")
  await preview.click()
  await expect(output).toHaveText("Dispatch date: 2028-03-31")
  await page.getByRole("button", { name: "Reset", exact: true }).click()
  await expect(field).toHaveValue("2028-02-29")
  await expect(output).toHaveCount(0)
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`refreshes native date feedback only after an uncancelled reset (${reducedMotion})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 820 })
    await page.emulateMedia({ reducedMotion })
    await page.goto("/#/components/DateField")
    const field = page.getByLabel("Dispatch date")
    const error = page.locator(".detail-stage .preview .limo-field-error")
    const reset = page.getByRole("button", { name: "Reset", exact: true })
    await field.fill("2028-04-01")
    await field.press("Enter")
    await expect(field).toHaveAttribute("aria-invalid", "true")
    await expect(error).toBeVisible()

    await field.evaluate((input: HTMLInputElement) => {
      document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
      input.dataset.beforeReset = ""
    })
    await reset.click()
    await expect(field).toHaveValue("2028-04-01")
    await expect(field).toHaveAttribute("aria-invalid", "true")
    await expect(error).toBeVisible()

    await reset.click()
    await expect(field).toHaveValue("2028-02-29")
    await expect(field).toHaveAttribute("data-before-reset", "")
    await expect(field).not.toHaveAttribute("aria-invalid", "true")
    await expect(error).toBeHidden()
    expect(
      await field.evaluate((input: HTMLInputElement) => ({
        valid: input.validity.valid,
        submitted: new FormData(input.form!).get(input.name),
      })),
    ).toEqual({ valid: true, submitted: "2028-02-29" })
  })
}

test.describe("touch and forced colors", () => {
  test.use({ hasTouch: true })

  test("keeps the control within a 224 px RTL form and accepts its touch actions", async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 840 })
    await page.emulateMedia({ colorScheme: "light", forcedColors: "active" })
    await page.goto("/#/components/DateField")
    const form = page.locator(".detail-stage .preview form")
    await form.evaluate((element: HTMLFormElement) => {
      element.dir = "rtl"
      element.style.inlineSize = "224px"
    })
    const field = form.getByLabel("Dispatch date")
    expect(
      await field.evaluate((input: HTMLInputElement) => {
        const bounds = input.getBoundingClientRect()
        const container = input.form!.getBoundingClientRect()
        return bounds.left >= container.left && bounds.right <= container.right
      }),
    ).toBe(true)

    await field.tap()
    await expect(field).toBeFocused()
    await field.fill("2028-03-01")
    await form.getByRole("button", { name: "Preview date" }).tap()
    await expect(form.getByRole("status")).toHaveText("Dispatch date: 2028-03-01")
    await form.getByRole("button", { name: "Reset", exact: true }).tap()
    await expect(field).toHaveValue("2028-02-29")
  })
})
