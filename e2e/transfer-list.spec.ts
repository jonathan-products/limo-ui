import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("filters and moves checked rows with the keyboard while the list follows its content", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.goto("/#/components/TransferList")
  const transfer = page.getByRole("group", { name: "Review artifacts" })
  const available = transfer.getByRole("group", { name: "Available" })
  const included = transfer.getByRole("group", { name: "Included" })
  const availableBounds = (await available.boundingBox())!
  const includedBounds = (await included.boundingBox())!
  expect(includedBounds.x).toBeGreaterThanOrEqual(availableBounds.x + availableBounds.width)
  const search = available.getByRole("searchbox", { name: "Search available" })
  await expect(search).toHaveAttribute("placeholder", "Search available")
  await expect(included.getByRole("searchbox", { name: "Search included" })).toHaveAttribute(
    "placeholder",
    "Search included",
  )
  const previewReports = available.getByRole("checkbox", { name: "Preview reports" })
  const action = available.getByRole("button", { name: "Include selected" })
  await expect(available.getByRole("checkbox", { name: "Security policy" })).toBeDisabled()

  const shell = available.locator(".limo-adaptive")
  await expect(shell).toHaveAttribute("style", /height: \d+px/)
  const expanded = (await shell.boundingBox())!.height
  await transfer.evaluate((element) => element.style.setProperty("--limo-duration", "2s"))
  await search.fill("preview")
  await expect(previewReports).toBeVisible()
  await expect(available.getByRole("checkbox")).toHaveCount(1)
  await expect
    .poll(() =>
      shell.evaluate((element) =>
        element
          .getAnimations()
          .some(
            (animation) => animation instanceof CSSTransition && animation.transitionProperty === "height",
          ),
      ),
    )
    .toBe(true)
  await expect.poll(async () => (await shell.boundingBox())!.height).toBeLessThan(expanded)
  await expect(search).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(previewReports).toBeFocused()
  await page.keyboard.press("Space")
  await expect(previewReports).toBeChecked()
  await page.keyboard.press("Tab")
  await expect(action).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(search).toBeFocused()
  await expect(available.getByText("No matches")).toBeVisible()
  await expect(included.getByRole("checkbox", { name: "Preview reports" })).not.toBeChecked()

  const includedSearch = included.getByRole("searchbox")
  await includedSearch.fill("preview")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Space")
  await page.keyboard.press("Tab")
  await expect(included.getByRole("button", { name: "Remove selected" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(includedSearch).toBeFocused()
  await expect(included.getByText("No matches")).toBeVisible()
  await expect(available.getByRole("checkbox", { name: "Preview reports" })).not.toBeChecked()
})

test("shows an entire filtered row after the height transition settles", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/TransferList")
  const available = page.getByRole("group", { name: "Available", exact: true })
  const scroll = available.locator(".limo-transfer-scroll")
  const shell = scroll.locator(".limo-adaptive")
  await expect(shell).toHaveAttribute("style", /height: \d+px/)
  const initialHeight = await shell.evaluate((element: HTMLElement) => element.style.height)
  await available.getByRole("searchbox").fill("preview")
  await expect(available.getByRole("checkbox")).toHaveCount(1)
  await expect(shell).not.toHaveAttribute("style", `height: ${initialHeight};`)
  await expect
    .poll(() =>
      shell.evaluate((element: HTMLElement) => {
        return (
          element.getAnimations().length === 0 &&
          Math.abs(element.getBoundingClientRect().height - parseFloat(element.style.height)) <= 1
        )
      }),
    )
    .toBe(true)
  const row = scroll.locator(".limo-transfer-option")
  const viewport = (await scroll.boundingBox())!
  const bounds = (await row.boundingBox())!
  expect(bounds.y).toBeGreaterThan(viewport.y)
  expect(bounds.y + bounds.height).toBeLessThan(viewport.y + viewport.height)
  expect(await scroll.evaluate((element) => element.scrollHeight)).toBe(
    await scroll.evaluate((element) => element.clientHeight),
  )
})

test.describe("narrow layouts", () => {
  test.use({ hasTouch: true })

  test("stacks both groups in a 224px RTL container and moves an item by touch in dark reduced motion", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    await page.goto("/#/components/TransferList")
    await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const transfer = page.getByRole("group", { name: "Review artifacts" })
    await transfer.evaluate((element) => {
      element.setAttribute("dir", "rtl")
      element.style.inlineSize = "224px"
      document.documentElement.style.fontSize = "20px"
    })
    const available = transfer.getByRole("group", { name: "Available" })
    const included = transfer.getByRole("group", { name: "Included" })

    const first = (await available.boundingBox())!
    const second = (await included.boundingBox())!
    expect(first.width).toBeLessThanOrEqual(224)
    expect(second.width).toBeLessThanOrEqual(224)
    expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)
    expect(await transfer.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(224)

    const checkbox = available.getByRole("checkbox", { name: "Build logs" })
    await checkbox.tap()
    await expect(checkbox).toBeChecked()
    await available.getByRole("button", { name: "Include selected" }).tap()
    await expect(available.getByRole("searchbox")).toBeFocused()
    await expect(included.getByRole("checkbox", { name: "Build logs" })).toBeVisible()
    await expect(available.getByRole("button", { name: "Include selected" })).toBeDisabled()

    const { violations } = await new AxeBuilder({ page })
      .include(".limo-transfer-list")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([])
  })
})
