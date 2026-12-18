import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`preserves the edit when an ancestor cancels an activated reset (${reducedMotion})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.emulateMedia({ reducedMotion })
    await page.goto("/#/components/ColorField")
    const form = page.getByRole("form", { name: "Theme settings" })
    const input = form.getByRole("textbox", { name: "Accent color" })
    const reset = form.getByRole("button", { name: "Reset" })
    const submittedColor = () =>
      form.evaluate((node) => new FormData(node as HTMLFormElement).get("accent"))
    await input.fill("#A9C")
    await input.press("Enter")
    await expect(input).toHaveValue("#aa99cc")

    await form.evaluate((node) => {
      node.ownerDocument.addEventListener(
        "reset",
        (event) => {
          if (event.target !== node) return
          event.preventDefault()
          node.dataset.resetCancelled = "true"
        },
        { once: true },
      )
    })
    if (reducedMotion === "reduce") {
      await reset.focus()
      await reset.press("Space")
    } else {
      await reset.click()
    }
    await expect(form).toHaveAttribute("data-reset-cancelled", "true")
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    await expect(input).toHaveValue("#aa99cc")
    expect(await submittedColor()).toBe("#aa99cc")
    await expect(form.getByRole("img", { name: "Color preview #aa99cc" })).toBeVisible()

    await reset.click()
    await expect(input).toHaveValue("#275b92")
    expect(await submittedColor()).toBe("#275b92")
  })
}

test("blocks an incomplete hex edit and submits the accepted canonical color at phone width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ColorField")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
  const form = page.getByRole("form", { name: "Theme settings" })
  const entry = form.getByRole("textbox", { name: "Accent color" })
  const editor = form.locator(".limo-color-field-editor")
  const swatch = editor.getByRole("img")
  await expect(entry).toHaveValue("#275b92")
  const initialBounds = await editor.boundingBox()
  await entry.fill("#A9")
  await expect(swatch).toHaveAccessibleName("Color preview #275b92")
  await entry.press("Enter")
  await expect(entry).toBeFocused()
  await expect(entry).toHaveAttribute("aria-invalid", "true")
  await expect(form.getByText("Enter a hex color such as #369 or #336699.")).toBeVisible()
  await expect(form.locator("output")).toHaveCount(0)
  expect(await form.evaluate((node) => new FormData(node as HTMLFormElement).has("accent"))).toBe(false)
  expect((await editor.boundingBox())?.height).toBe(initialBounds?.height)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-color-field")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([])

  await entry.fill("#A9C")
  await expect(swatch).toHaveCSS("background-color", "rgb(170, 153, 204)")
  await expect(entry).toHaveValue("#A9C")
  await entry.press("Enter")
  await expect(form.locator("output")).toHaveText("Saved #aa99cc")
  await expect(entry).toHaveValue("#aa99cc")
  await form.getByRole("button", { name: "Reset" }).click()
  await expect(entry).toHaveValue("#275b92")
  await expect(form.locator("output")).toHaveCount(0)
})

test("keeps the editor and preview inside a 224 px container with normal motion", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 800 })
  await page.goto("/#/components/ColorField")
  const form = page.getByRole("form", { name: "Theme settings" })
  await form.evaluate((node) => {
    node.style.inlineSize = "224px"
  })
  const entry = form.getByRole("textbox", { name: "Accent color" })
  const swatch = form.getByRole("img", { name: "Color preview #275b92" })
  await entry.focus()
  await entry.press("Home")
  await entry.press("ArrowRight")
  await entry.press("Delete")
  await entry.press("F")
  await expect(entry).toHaveValue("#F75b92")
  expect(await entry.evaluate((node: HTMLInputElement) => node.selectionStart)).toBe(2)
  await expect(swatch).toHaveCount(0)
  await expect(form.getByRole("img", { name: "Color preview #f75b92" })).toBeVisible()
  const [formBounds, inputBounds] = await Promise.all([form.boundingBox(), entry.boundingBox()])
  expect(inputBounds!.x + inputBounds!.width).toBeLessThanOrEqual(formBounds!.x + formBounds!.width + 0.5)
})
