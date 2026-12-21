import { expect, test } from "@playwright/test"

test("wraps segments before splitting ordinary words", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/Segmented")
  const group = page.getByRole("radiogroup", { name: "Reading density" })
  const comfortable = group.getByRole("radio", { name: "Comfortable reading" })

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(comfortable).toBeVisible()
    const brokenWords = await group.locator(".limo-segmented-label > span").evaluateAll((labels) =>
      labels.flatMap((label) => {
        const text = label.firstChild!
        return Array.from(text.textContent!.matchAll(/\S+/g), (word) => {
          const range = document.createRange()
          range.setStart(text, word.index!)
          range.setEnd(text, word.index! + word[0].length)
          return range.getClientRects().length > 1 ? word[0] : ""
        }).filter(Boolean)
      }),
    )
    expect(brokenWords).toEqual([])
  }

  const rows = await group
    .locator(":scope > label")
    .evaluateAll((segments) => new Set(segments.map((segment) => segment.getBoundingClientRect().top)).size)
  expect(rows).toBeGreaterThan(1)
  await group.getByRole("radio", { name: "Compact" }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(comfortable).toBeChecked()
  await expect(comfortable).toBeFocused()

  for (const direction of ["ltr", "rtl"]) {
    await page.locator("html").evaluate((html, dir) => html.setAttribute("dir", dir), direction)
    const spacious = group.getByRole("radio", { name: "Spacious" })
    await spacious.click()
    await expect(spacious).toBeChecked()
    await expect
      .poll(() =>
        group.evaluate((element) => {
          const selected = element.querySelector<HTMLElement>("label:has([data-checked])")!
          const indicator = getComputedStyle(element, "::before")
          const position = new DOMMatrixReadOnly(indicator.transform)
          return position.m41 === selected.offsetLeft && position.m42 === selected.offsetTop
        }),
      )
      .toBe(true)
    await group.getByRole("radio", { name: "Compact" }).click()
  }

  const label = group.locator(".limo-segmented-label > span").first()
  await label.evaluate((element) => {
    element.textContent = "UnbreakableLabel".repeat(10)
  })
  expect(await label.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
