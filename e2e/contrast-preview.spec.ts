import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("reports the evaluated colors immediately as the fields change at phone width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto("/#/components/ContrastPreview")
  const region = page.getByRole("region", { name: "Text contrast" })
  const result = region.getByRole("status")
  const text = page.getByRole("textbox", { name: "Text color" })
  const background = page.getByRole("textbox", { name: "Background color" })
  const sample = region.locator(".limo-contrast-preview-sample")
  const initialSample = await sample.boundingBox()
  expect(initialSample).not.toBeNull()

  await background.fill("#fff")
  await text.fill("#000")
  await expect(result).toContainText("21.00:1")
  await expect(result.getByText("Pass")).toHaveCount(2)
  await expect(sample).toHaveCSS("color", "rgb(0, 0, 0)")
  await expect(sample).toHaveCSS("background-color", "rgb(255, 255, 255)")
  const { violations: passingViolations } = await new AxeBuilder({ page })
    .include(".limo-contrast-preview")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(passingViolations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([])

  await text.fill("#6363f8")
  await expect(text).toBeFocused()
  await expect(result).toContainText("4.49:1")
  await expect(result.getByText("Pass")).toHaveCount(1)
  await expect(result.getByText("Fail")).toHaveCount(1)
  await text.fill("#12")
  await text.press("Tab")
  await expect(background).toBeFocused()
  await expect(result).toContainText("#6363f8")
  await expect(sample).toHaveCSS("color", "rgb(99, 99, 248)")

  await text.clear()
  await expect(result).toContainText("Use two opaque hex colors.")
  await expect(result.getByText(/^(Pass|Fail)$/)).toHaveCount(0)
  await text.fill("#8b8bec")
  await expect(result).toContainText("2.99:1")
  await expect(result.getByText("Fail")).toHaveCount(2)
  expect((await sample.boundingBox())?.height).toBe(initialSample?.height)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  // The decorative sample intentionally displays the failing pair. Its result stays readable.
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-contrast-preview-result")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([])
})

test("fits narrow RTL at enlarged text and preserves pair results in forced colors", async ({ page }) => {
  await page.setViewportSize({ width: 1150, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/ContrastPreview")
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const region = page.getByRole("region", { name: "Text contrast" })
  const result = region.getByRole("status")
  const sample = region.locator(".limo-contrast-preview-sample")
  await expect(sample).toHaveCSS("background-color", "rgb(237, 245, 250)")
  const computed = await result.textContent()
  await region.evaluate((node) => {
    node.setAttribute("dir", "rtl")
    node.style.inlineSize = "224px"
    document.documentElement.style.fontSize = "20px"
  })
  const sizes = await region.evaluate((node) => {
    const children = Array.from(node.children)
    return {
      outer: node.clientWidth,
      content: node.scrollWidth,
      widths: children.map((child) => child.clientWidth),
    }
  })
  expect(sizes.outer).toBe(224)
  expect(sizes.content).toBe(sizes.outer)
  expect(sizes.widths.every((width) => width <= sizes.outer)).toBe(true)
  await expect(result).toHaveText(computed ?? "")

  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
  await expect(result.getByText("Sample uses system colors. Results use the hex pair.")).toBeVisible()
  await expect(result).toContainText("Foreground #254b66 on background #edf5fa")
  await expect(result.getByText("Pass")).toHaveCount(2)
  await expect(sample).not.toHaveCSS("background-color", "rgb(237, 245, 250)")
})

for (const { theme, reducedMotion } of [
  { theme: "light", reducedMotion: "no-preference" },
  { theme: "dark", reducedMotion: "reduce" },
] as const) {
  test(`keeps both preview columns in place while clearing and restoring color (${theme})`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1150, height: 800 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion })
    await page.goto("/#/components/ContrastPreview")
    if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click()

    const region = page.getByRole("region", { name: "Text contrast" })
    const result = region.getByRole("status")
    const foreground = page.getByRole("textbox", { name: "Text color" })
    const background = page.getByRole("textbox", { name: "Background color" })
    await region.evaluate(async (node) => {
      node.style.inlineSize = "588px"
      await document.fonts.ready
    })
    await background.fill("#ffffff")
    await foreground.fill("#000000")
    await expect(result).toContainText("21.00:1")

    const measureColumns = () =>
      region.evaluate((node) => {
        const bounds = node.getBoundingClientRect()
        return Array.from(node.children, (child) => {
          const { left, top, width } = child.getBoundingClientRect()
          return {
            x: left - bounds.left,
            y: top - bounds.top,
            width,
            overflow: child.scrollWidth - child.clientWidth,
          }
        })
      })
    const initial = await measureColumns()
    expect(initial).toHaveLength(2)
    expect(initial[0].y).toBe(initial[1].y)
    expect(initial[1].x).toBeGreaterThan(initial[0].width)

    const expectStableColumns = async () => {
      const columns = await measureColumns()
      for (const [index, column] of columns.entries()) {
        expect(Math.abs(column.x - initial[index].x), `column ${index + 1} position`).toBeLessThanOrEqual(1)
        expect(
          Math.abs(column.width - initial[index].width),
          `column ${index + 1} width`,
        ).toBeLessThanOrEqual(1)
        expect(column.overflow).toBeLessThanOrEqual(0)
      }
    }

    await foreground.clear()
    await expect(result).toContainText("Use two opaque hex colors.")
    await expect(result.getByText(/^(Pass|Fail)$/)).toHaveCount(0)
    await expect(foreground).toBeFocused()
    await expectStableColumns()

    await foreground.fill("#000000")
    await expect(result).toContainText("21.00:1")
    await expect(result.getByText("Pass")).toHaveCount(2)
    await expectStableColumns()
    expect(Math.abs(initial[0].width - initial[1].width)).toBeLessThanOrEqual(1)
    await foreground.press("Tab")
    await expect(background).toBeFocused()
  })
}
