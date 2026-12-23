import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort())
  if (process.env.PATCHWORK_ISOLATED === "1") {
    await page.goto("/site/cases/codex/preview.html")
  } else {
    await page.goto("/#/cases")
    await page.locator('a[href="#/cases/codex"]').first().click()
  }
  await expect(page.getByRole("region", { name: "File review" })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" })
const diff = (page: Page) => page.getByRole("region", { name: "Changes in src/totals.ts" })
const review = (page: Page) => button(page, "Review & apply")

test("review both sides and restore the cursor to the code", async ({ page }) => {
  const region = diff(page)
  await region.focus()
  for (let i = 0; i < 7; i++) await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await expect(page.getByText(/Old line 8/)).toBeVisible()
  await expect(page.getByRole("textbox", { name: "Comment", exact: true })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(region).toBeFocused()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await expect(page.getByText(/New line 7/)).toBeVisible()
  await page.getByRole("textbox", { name: "Comment", exact: true }).fill("Check null too")
  await button(page, "Add comment").click()
  await expect(region).toBeFocused()
  await button(page, "Comments, 1 open").click()
  await expect(page.getByText("Check null too")).toBeVisible()
  await button(page, "Resolve").click()
  await page.keyboard.press("Escape")
  await expect(button(page, "Comments, 0 open")).toBeFocused()
})

test("reject, revise, approve and verify the local tree and history", async ({ page }) => {
  await review(page).click()
  await button(page, "Reject").click()
  await page.getByRole("radio", { name: "Working tree" }).click()
  await expect(page.getByLabel("src/totals.ts")).toContainText("item.sale || item.price")
  await button(page, "Revise patch").click()
  await expect(diff(page)).toContainText("sum += sale ?? price", { timeout: 9000 })
  await review(page).click()
  await button(page, "Approve").click()
  await expect(page.getByText(/All checks passed/)).toBeVisible()
  await page.getByRole("radio", { name: "Working tree" }).click()
  await expect(page.getByLabel("src/totals.ts")).toContainText("sum += sale ?? price")
  await expect(page.getByLabel("tests/totals.test.ts")).toContainText("sale: null")
  await button(page, "Run history").click()
  await page.getByRole("searchbox", { name: "Filter spans" }).fill("Apply patch")
  await expect(page.getByText(/Applied revision 2/)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(button(page, "Run history")).toBeFocused()
  await button(page, "Reset task").click()
  await page.getByRole("dialog").getByRole("button", { name: "Reset task" }).click()
  await expect(button(page, "Start agent")).toBeVisible()
})

test("switch between paused and running tasks and retry failed checks", async ({ page }) => {
  await button(page, /Trim coupon/).click()
  await button(page, "Start agent").click()
  await button(page, "Pause").click()
  await button(page, /Exclude archived/).click()
  await button(page, "Start agent").click()
  await button(page, /Trim coupon/).click()
  await expect(button(page, "Resume")).toBeVisible()
  await button(page, "Resume").press("Enter")
  await expect(review(page)).toBeFocused({ timeout: 8500 })
  await review(page).click()
  await button(page, "Approve").click()
  await expect(page.getByText(/Coupon fixture unavailable/)).toBeVisible()
  await expect(button(page, "Retry tests")).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(button(page, "Reset task")).toBeFocused()
  await expect(page.getByText(/All checks passed/)).toBeVisible()
  await button(page, /Exclude archived/).click()
  await expect(review(page)).toBeVisible()
  await expect(page.getByText(/All checks passed/)).toHaveCount(0)
})
test("change selection by keyboard in the task file tree", async ({ page }) => {
  const tree = page.getByRole("tree", { name: "Task files" })
  await button(page, "Switch to dark theme").click()
  const selectedRow = tree.locator(".limo-tree-row[data-selected]")
  // The persistent selection marker must remain visible through the row.
  await expect(selectedRow).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  await tree.focus()
  await tree.press("End")
  await tree.press("Enter")
  await expect(page.locator(".pw-file-title").last()).toBeInViewport()
  await expect(page.getByRole("treeitem", { name: /totals.test.ts/ })).toHaveAttribute(
    "aria-selected",
    "true",
  )
})
test("no automated accessibility violations", async ({ page }) => {
  const scan = await new AxeBuilder({ page }).include(".pw-case").analyze()
  expect(scan.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
})
test.describe("touch", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
  })
  test("reopen the selected file from the drawer and comment by touch", async ({ page }) => {
    await button(page, "Agent").tap()
    await button(page, "Open workspace").tap()
    await page.getByRole("treeitem", { name: /^totals.ts/ }).tap()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(diff(page)).toBeVisible()
    await diff(page).locator("tr[data-change=added]").first().tap()
    await expect(page.getByText(/New line 7/)).toBeVisible()
    await button(page, "Cancel").tap()
    await review(page).tap()
    await expect(button(page, "Approve")).toBeInViewport()
    await expect(page.getByRole("dialog").evaluate((el) => el.scrollWidth - el.clientWidth)).resolves.toBe(
      0,
    )
  })
})
for (const width of [320, 390, 768, 1024, 1440]) {
  test("code owns the majority of each line at " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
    if (width === 320) await page.emulateMedia({ forcedColors: "active" })
    if (width === 1024) await button(page, "Switch to dark theme").click()
    const table = diff(page).getByRole("table")
    await expect(table).toBeVisible()
    const metrics = await table.evaluate((el) => ({
      code: el.querySelector("tbody td:last-child")!.clientWidth / el.clientWidth,
      overflow: [
        document.documentElement,
        ...document.querySelectorAll(".pw-case,.pw-scroll,.pw-diff,.limo-diff-wrapper,.pw-top"),
      ].map((e) => e.scrollWidth - e.clientWidth),
    }))
    expect(metrics.code).toBeGreaterThan(0.7)
    expect(Math.max(...metrics.overflow)).toBe(0)
  })
}
test("applies syntax ranges without changing selectable text, and restores on collapse", async ({
  page,
}) => {
  const region = diff(page)
  const keywords = () =>
    page.evaluate(() =>
      Array.from(CSS.highlights.entries())
        .filter(([key]) => key.endsWith("-keyword"))
        .flatMap(([, ranges]) => Array.from(ranges, (r) => r.toString())),
    )
  await expect.poll(keywords).toContain("export")
  const title = button(page, /src\/totals.ts/)
  await title.click()
  await expect(region).toHaveCount(0)
  await expect.poll(keywords).not.toContain("export")
  await title.click()
  await expect(region).toContainText("export function total")
  await expect.poll(keywords).toContain("export")
})
test("a background task cannot move a reviewer out of the current file", async ({ page }) => {
  await button(page, /Trim coupon/).click()
  await button(page, "Start agent").press("Enter")
  await button(page, /Preserve zero/).click()
  await diff(page).focus()
  await expect(button(page, /Trim coupon.*Ready for review/)).toBeVisible({ timeout: 8000 })
  await expect(diff(page)).toBeFocused()
})

test("hovering a comment target leaves the keyboard cursor on its own line", async ({ page }) => {
  const region = diff(page)
  await region.focus()
  const row = region.locator("tbody tr").nth(7)
  await row.hover()
  expect(await row.getAttribute("title")).toBe("Comment on old line 8")
  expect(await page.locator(".pw-diff-foot").first().innerText()).toContain("Keyboard · Row 1")
  await page.keyboard.press("Enter")
  await expect(page.getByText(/New line 1$/)).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(region).toBeFocused()
  await row.click({ position: { x: 8, y: 9 } })
  await expect(page.getByText(/Old line 8$/)).toBeVisible()
})

function lineGeometry(el: Element) {
  const range = new Range()
  const text = el.firstChild!
  const source = text.textContent!
  range.setStart(text, source.length - 1)
  range.setEnd(text, source.length)
  const last = range.getBoundingClientRect()
  range.setStart(text, source.search(/\S/))
  const [start, ...rest] = Array.from(range.getClientRects())
  return {
    source,
    first: start.x,
    wraps: rest.filter((rect) => rect.y > start.y).map((rect) => rect.x),
    x: last.x + 1,
    y: last.y + 3,
  }
}

test.describe("narrow review", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 740 },
    contextOptions: { reducedMotion: "reduce" },
  })

  test("task identity stays next to both actions through approval, failure and retry", async ({ page }) => {
    const identity = page.locator(".pw-mobile-id")
    expect(await identity.isVisible()).toBe(true)
    await expect(identity).toHaveAccessibleName(/orchard.*store.*#142.*Preserve zero.*Local demo/)
    await expect(identity).toContainText("Local demo")
    await expect(button(page, "Comments, 0 open")).toBeInViewport({ ratio: 1 })
    await expect(review(page)).toBeInViewport({ ratio: 1 })
    await button(page, "Open workspace").tap()
    await button(page, /Trim coupon/).tap()
    await expect(identity).toContainText("#139")
    await button(page, "Start agent").tap()
    await expect(review(page)).toBeInViewport({ ratio: 1, timeout: 8500 })
    await button(page, "Agent").tap()
    const agent = page.getByRole("article", { name: "Issue and agent" })
    await agent.evaluate((el) => (el.scrollTop = el.scrollHeight))
    expect(await agent.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
    await review(page).tap()
    await expect(button(page, "Approve")).toBeInViewport({ ratio: 1 })
    await expect(button(page, "Reject")).toBeInViewport({ ratio: 1 })
    await button(page, "Approve").tap()
    await expect(page.getByText(/Coupon fixture unavailable/)).toBeVisible()
    await expect(page.locator(".pw-result")).toBeInViewport({ ratio: 1 })
    await expect(button(page, "Retry tests")).toBeInViewport({ ratio: 1 })
    await agent.evaluate((el) => (el.scrollTop = el.scrollHeight))
    await button(page, "Retry tests").tap()
    await expect(page.getByText(/All checks passed/)).toBeVisible()
    await expect(page.locator(".pw-result")).toBeInViewport({ ratio: 1 })
    await expect(button(page, "Reset task")).toBeInViewport({ ratio: 1 })
  })

  for (const width of [320, 390]) {
    test("wrapped code keeps indentation and the original line target at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      for (const side of ["Old", "New"]) {
        const row = diff(page)
          .locator("tbody tr")
          .nth(side === "Old" ? 7 : 9)
        const code = row.locator("code")
        await code.scrollIntoViewIfNeeded()
        const geometry = await code.evaluate(lineGeometry)
        if (width === 320 || side === "New") expect(geometry.wraps.length).toBeGreaterThan(0)
        for (const x of geometry.wraps) expect(x).toBeGreaterThanOrEqual(geometry.first - 1)
        await page.touchscreen.tap(geometry.x, geometry.y)
        const dialog = page.getByRole("dialog")
        await expect(dialog).toContainText(side + " line 8")
        const quote = await dialog.locator("pre").evaluate(lineGeometry)
        expect(quote.source).toBe(geometry.source)
        for (const x of quote.wraps) expect(x).toBeGreaterThanOrEqual(quote.first - 1)
        if (side === "New") {
          await dialog.getByRole("textbox", { name: "Comment" }).fill("Preserve zero")
          await button(page, "Add comment").tap()
          await expect(button(page, "Comments, 1 open")).toBeInViewport({ ratio: 1 })
        } else await button(page, "Cancel").tap()
        await expect(diff(page)).toBeFocused()
      }
    })
  }
})
