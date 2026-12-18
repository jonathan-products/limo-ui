import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test.use({ locale: "en-US", timezoneId: "America/New_York" })

test("edits, validates and submits one local date and time at 320 px in dark mode", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 820 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
  await page.goto("/#/components/DateTimeField")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const form = page.locator(".detail-stage .preview form")
  const field = form.getByLabel("Handoff time")
  const error = form.locator(".limo-field-error")
  const submit = form.getByRole("button", { name: "Confirm handoff" })
  const initial = "2028-02-29T09:00"

  await expect(field).toHaveValue(initial)
  await expect(field).toHaveCSS("color-scheme", "dark")
  await expect(field).toHaveAccessibleDescription("Use warehouse time on February 29, 09:00–17:00.")
  await field.focus()
  // en-US native segments run month, day, year, hour, and minute.
  for (let index = 0; index < 3; index += 1) await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowUp")
  await expect(field).toHaveValue("2028-02-29T10:00")
  await page.keyboard.press("ArrowRight")
  await page.keyboard.press("ArrowUp")
  await expect(field).toHaveValue("2028-02-29T10:15")
  await expect(field).toBeFocused()

  const topInForm = () =>
    field.evaluate(
      (input: HTMLInputElement) =>
        input.getBoundingClientRect().top - input.form!.getBoundingClientRect().top,
    )
  const inputTop = await topInForm()
  const inputHeight = (await field.boundingBox())!.height
  await field.fill("2028-02-29T17:15")
  await submit.click()
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await expect(error).toBeVisible()
  await expect(form.getByRole("status")).toHaveCount(0)
  expect(await topInForm()).toBeCloseTo(inputTop)
  expect((await field.boundingBox())!.height).toBeCloseTo(inputHeight)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".detail-stage .preview form")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  const reset = form.getByRole("button", { name: "Reset", exact: true })
  await field.evaluate((input: HTMLInputElement) => {
    input.dataset.originalHandoffField = ""
    document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
  })
  await reset.click()
  await expect(field).toHaveValue("2028-02-29T17:15")
  await expect(error).toBeVisible()
  await reset.click()
  await expect(field).toHaveValue(initial)
  await expect(field).toHaveAttribute("data-original-handoff-field", "")
  await expect(field).not.toHaveAttribute("aria-invalid", "true")
  await expect(error).toBeHidden()

  await field.fill("2028-02-29T14:30")
  await field.press("Enter")
  await expect(form.getByRole("status")).toHaveText("Handoff time: 2028-02-29T14:30")

  await field.evaluate((input: HTMLInputElement) => {
    document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
    input.form!.addEventListener("reset", (event) => {
      // Wait one task so a premature example reset cannot pass the assertion.
      setTimeout(() => {
        input.dataset.canceledReset = String(event.defaultPrevented)
      }, 0)
    }, { once: true })
  })
  await reset.click()
  await expect(field).toHaveAttribute("data-canceled-reset", "true")
  await expect(field).toHaveValue("2028-02-29T14:30")
  await expect(form.getByRole("status")).toHaveText("Handoff time: 2028-02-29T14:30")
  await reset.click()
  await expect(field).toHaveValue(initial)
  await expect(form.getByRole("status")).toHaveCount(0)
})

test.describe("touch and forced colors", () => {
  test.use({ hasTouch: true })

  test("fits a 224 px RTL form and supports touch submit and reset", async ({ page }) => {
    await page.setViewportSize({ width: 1120, height: 840 })
    await page.emulateMedia({ colorScheme: "light", forcedColors: "active" })
    await page.goto("/#/components/DateTimeField")
    const form = page.locator(".detail-stage .preview form")
    await form.evaluate((element: HTMLFormElement) => {
      element.dir = "rtl"
      element.style.inlineSize = "224px"
      document.documentElement.style.fontSize = "20px"
    })
    const field = form.getByLabel("Handoff time")
    expect(
      await field.evaluate((input: HTMLInputElement) => {
        const bounds = input.getBoundingClientRect()
        const container = input.form!.getBoundingClientRect()
        return (
          bounds.left >= container.left &&
          bounds.right <= container.right &&
          input.scrollWidth <= input.clientWidth + 1
        )
      }),
    ).toBe(true)

    await field.tap()
    await expect(field).toBeFocused()
    await field.fill("2028-02-29T13:45")
    await form.getByRole("button", { name: "Confirm handoff" }).tap()
    await expect(form.getByRole("status")).toHaveText("Handoff time: 2028-02-29T13:45")
    await form.getByRole("button", { name: "Reset", exact: true }).tap()
    await expect(field).toHaveValue("2028-02-29T09:00")
    await expect(form.getByRole("status")).toHaveCount(0)
  })
})
