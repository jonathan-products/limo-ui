import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("keeps a selected deployment and a visible focus through window changes, sorting and horizontal scroll", async ({
  page,
}) => {
  await page.goto("/#/components/DataGrid")
  await page.getByRole("button", { name: "5,000 rows" }).click()
  const grid = page.getByRole("grid", { name: "Deployments" })
  const host = page.locator(".limo-data-scroll[data-windowed]")
  await host.evaluate((el) => (el.style.inlineSize = "364px"))
  await expect(grid).toHaveAttribute("aria-rowcount", "5001")
  expect(await grid.getByRole("row").count()).toBeLessThan(16)
  const start = grid.getByRole("gridcell", { name: "R-0001", exact: true })
  await expect(start).toHaveAttribute("data-frozen", "start")
  const before = await start.boundingBox()
  await start.press("PageDown")
  const focused = grid.locator("td:focus")
  await expect(focused).toHaveText(/^R-000[56]$/)
  await page.keyboard.press("Control+End")
  const last = grid.locator("tr[aria-rowindex='5001']")
  await expect(last.locator("td:last-child")).toBeFocused()
  const pinned = last.getByRole("gridcell", { name: "R-5000", exact: true })
  expect(Math.abs((await pinned.boundingBox())!.x - before!.x)).toBeLessThan(2)
  const hostBox = (await host.boundingBox())!
  const end = (await focused.boundingBox())!
  expect(end.x + end.width).toBeLessThanOrEqual(hostBox.x + hostBox.width)
  expect(end.y + end.height).toBeLessThanOrEqual(hostBox.y + hostBox.height)
  expect(await host.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100)
  await page.keyboard.press("Space")
  await page.keyboard.press("Home")
  await page.keyboard.press("ArrowRight")
  const neighbor = (await focused.boundingBox())!
  expect(neighbor.x).toBeGreaterThanOrEqual(before!.x + before!.width - 1)
  await host.evaluate((el) => (el.scrollLeft = el.scrollWidth))
  await expect.poll(async () => (await focused.boundingBox())!.x).toBeGreaterThanOrEqual(before!.x - 1)
  const sort = grid.getByRole("button", { name: "Run", exact: true })
  await sort.click()
  await sort.click()
  await expect(grid.locator("tr[aria-rowindex='2']")).toHaveAttribute("aria-selected", "true")
  await expect(grid.getByRole("checkbox", { name: "Select R-5000" })).toBeChecked()
  await expect(sort).toBeFocused()
  await grid.getByRole("gridcell", { name: "R-5000", exact: true }).focus()
  await host.evaluate((el) => (el.scrollTop = 48000))
  await expect(focused).toHaveText("R-4000")
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-data-grid")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze()
  expect(violations.map((v) => v.id)).toEqual([])
})

test.describe("mobile window", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 810 } })
  test("hands off a panned row checkbox without changing selection or stealing outside focus", async ({
    page,
  }) => {
    await page.goto("/#/components/DataGrid")
    const mode = page.getByRole("button", { name: "5,000 rows" })
    await mode.tap()
    const host = page.locator(".limo-data-scroll[data-windowed]")
    await host.evaluate((el) => (el.style.inlineSize = "220px"))
    await expect(host.locator("[data-frozen]")).toHaveCount(0)
    const row = host.locator("tr[aria-rowindex='3']")
    const check = row.getByRole("checkbox")
    await check.tap()
    await expect(check).toBeFocused()
    await host.evaluate((el) => (el.scrollLeft = el.scrollWidth))
    await expect(row.locator("td:last-child")).toBeFocused()
    await expect(check).toBeChecked()
    // No complete column fits. Pan across a seam and keep the larger visible slice.
    await host.evaluate((el) => (el.style.inlineSize = "130px"))
    await expect
      .poll(() => host.evaluate((el) => el.scrollLeft + el.clientWidth === el.scrollWidth))
      .toBe(true)
    const offset = await host.evaluate((el) => {
      const region = el.querySelector("thead th:nth-child(4)")!
      return Math.round(
        region.getBoundingClientRect().left - el.querySelector("table")!.getBoundingClientRect().left - 50,
      )
    })
    await host.evaluate((el, x) => (el.scrollLeft = x), offset)
    await expect(row.locator("td:nth-child(4)")).toBeFocused()
    expect(await host.evaluate((el) => el.scrollLeft)).toBe(offset)
    await mode.focus()
    await host.evaluate(
      (el) =>
        new Promise<void>((resolve) => {
          el.addEventListener("scroll", () => requestAnimationFrame(() => resolve()), { once: true })
          el.scrollLeft = 0
        }),
    )
    await expect(mode).toBeFocused()
    await expect(check).toBeChecked()
  })
  test("unpins when cramped and keeps the active column reachable in RTL", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=zh-CN#/components/DataGrid")
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    await page.getByRole("button", { name: "5,000 行" }).tap()
    const host = page.locator(".limo-data-scroll[data-windowed]")
    const label = host.getByRole("gridcell", { name: "R-0001", exact: true })
    await expect(label).toHaveAttribute("data-frozen", "start")
    await label.press("End")
    await page.keyboard.press("Home")
    await host.evaluate((el) => (el.style.inlineSize = "220px"))
    await expect(host.locator("[data-frozen]")).toHaveCount(0)
    await expect(label).toBeFocused()
    await expect
      .poll(async () => (await label.boundingBox())!.x)
      .toBeGreaterThanOrEqual((await host.boundingBox())!.x)
    await page.keyboard.press("End")
    await host.evaluate((el) => (el.scrollLeft = 0))
    await expect(label).toBeFocused()
    await host.evaluate((el) => {
      el.setAttribute("dir", "rtl")
      el.style.inlineSize = "220px"
    })
    await expect(host.locator("[data-frozen]")).toHaveCount(0)
    const first = host.getByRole("gridcell", { name: "R-0001", exact: true })
    await first.press("ArrowLeft")
    await expect(host.locator("td:focus")).toHaveText("Studio")
    await page.keyboard.press("End")
    const rect = (await host.locator("td:focus").boundingBox())!
    const frame = (await host.boundingBox())!
    expect(rect.x).toBeGreaterThanOrEqual(frame.x)
    expect(rect.x + rect.width).toBeLessThanOrEqual(frame.x + frame.width)
    await page.keyboard.press("Home")
    await expect(first).toBeFocused()
    await host.locator("tbody input").first().tap()
    await expect(host.locator("tbody input").first()).toBeChecked()
  })
})
