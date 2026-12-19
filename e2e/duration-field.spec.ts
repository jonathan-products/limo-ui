import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("submits elapsed minutes and respects native validation and late reset cancellation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 840 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" })
  await page.goto("/#/components/DurationField")
  const form = page.getByRole("form", { name: "Render budget" })
  const field = form.getByRole("spinbutton", { name: "Render time" })
  const equivalent = form.getByLabel("Duration equivalent")
  const reserved = form.getByLabel("Render reservation")
  const reset = form.getByRole("button", { name: "Reset", exact: true })
  const submit = form.getByRole("button", { name: "Reserve time" })
  const anchor = () =>
    field.evaluate((node: HTMLInputElement) => ({
      top: node.getBoundingClientRect().top - node.form!.getBoundingClientRect().top,
      height: node.getBoundingClientRect().height,
    }))

  await expect(field).toHaveValue("95")
  await field.focus()
  await field.press("ArrowUp")
  await expect(field).toHaveValue("100")
  await expect(equivalent).toHaveText("1 hour 40 minutes")
  await expect(field).toBeFocused()
  const initialAnchor = await anchor()
  await field.fill("1505")
  await field.press("Enter")
  await expect(reserved).toHaveText("1505 minutes reserved")
  await expect(equivalent).toHaveText("25 hours 5 minutes")

  await field.fill("2885")
  await submit.click()
  await expect(field).toBeFocused()
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await expect(form.locator(".limo-field-error")).toBeVisible()
  expect(await anchor()).toEqual(initialAnchor)
  await expect(reserved).toHaveText("1505 minutes reserved")

  await reset.evaluate((control: HTMLButtonElement) => {
    document.addEventListener("reset", (event) => event.preventDefault(), { once: true })
    control.form!.addEventListener(
      "reset",
      (event) => {
        setTimeout(() => {
          control.dataset.resetCanceled = String(event.defaultPrevented)
        }, 0)
      },
      { once: true },
    )
  })
  await reset.click()
  await expect(reset).toHaveAttribute("data-reset-canceled", "true")
  await expect(field).toHaveValue("2885")
  await expect(field).toHaveAttribute("aria-invalid", "true")
  await expect(equivalent).toHaveText("48 hours 5 minutes")
  await expect(reserved).toHaveText("1505 minutes reserved")

  const immediate = await form.evaluate((element: HTMLFormElement) => {
    element.reset()
    return new FormData(element).get("minutes")
  })
  expect(immediate).toBe("95")
  await expect(field).toHaveValue("95")
  await expect(equivalent).toHaveText("1 hour 35 minutes")
  await expect(field).not.toHaveAttribute("aria-invalid", "true")
  await expect(reserved).toHaveCount(0)
  expect(await anchor()).toEqual(initialAnchor)
})

test.describe("touch and larger text", () => {
  test.use({ hasTouch: true })

  test("shows the equivalent in a 224 px RTL form with reduced motion and forced colors", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 840 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    await page.goto("/#/components/DurationField")
    await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const form = page.getByRole("form", { name: "Render budget" })
    await form.evaluate((element: HTMLFormElement) => {
      element.dir = "rtl"
      element.style.inlineSize = "224px"
      document.documentElement.style.fontSize = "20px"
    })
    const { violations } = await new AxeBuilder({ page })
      .include("form[aria-label='Render budget']")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(
      violations.map(({ id, nodes }) => [
        id,
        nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      ]),
    ).toEqual([])
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce", forcedColors: "active" })
    const field = form.getByRole("spinbutton", { name: "Render time" })
    const equivalent = form.getByLabel("Duration equivalent")
    await field.tap()
    await expect(field).toBeFocused()
    await field.fill("2880")
    await expect(equivalent).toHaveText("48 hours")
    await expect(field).toHaveAccessibleDescription(
      "Enter whole minutes. Estimate the time this render can use.",
    )
    await form.getByRole("button", { name: "Reserve time" }).tap()
    await expect(form.getByLabel("Render reservation")).toHaveText("2880 minutes reserved")

    for (const element of [field, equivalent]) {
      expect(
        await element.evaluate((node) => {
          const bounds = node.getBoundingClientRect()
          const container = node.closest("form")!.getBoundingClientRect()
          return bounds.left >= container.left && bounds.right <= container.right
        }),
      ).toBe(true)
    }

    const palette = await equivalent.evaluate((node) => {
      const probe = document.createElement("span")
      probe.style.color = "CanvasText"
      document.body.append(probe)
      const systemTextColor = getComputedStyle(probe).color
      probe.remove()
      return { text: getComputedStyle(node).color, systemTextColor }
    })
    expect(palette.text).toBe(palette.systemTextColor)
  })
})
