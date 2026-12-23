import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test.beforeEach(async ({ page }) => {
  await page.route("https://**", (route) => route.abort())
  if (process.env.LUMEN_ISOLATED === "1") await page.goto("/site/cases/langfuse/preview.html")
  else {
    await page.goto("/#/cases")
    await page.locator('a[href="#/cases/langfuse"]').first().click()
  }
  await expect(page.locator(".lf-case")).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
})
const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" })
const search = (page: Page) => page.getByRole("searchbox", { name: "Search traces" })
const evidence = (page: Page) => page.getByRole("region", { name: "Observation details" })
async function fits(page: Page) {
  const excess = await page
    .locator("html,.lf-case,.lf-list,.lf-nav,.lf-inspect,.lf-grid,.lf-call, .lf-surface, .lf-call pre")
    .evaluateAll((nodes) =>
      nodes
        .filter((n) => n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1)
        .map((n) => [n.className, n.scrollWidth - n.clientWidth]),
    )
  expect(excess).toEqual([])
}
test("separate latency and cost outliers, compare their answers and rate the baseline", async ({
  page,
}) => {
  await button(page, "Cost").click()
  await expect(page.locator(".lf-name").first()).toHaveAttribute("data-id", "tr_1be7")
  await button(page, "Cost").click()
  await expect(page.locator(".lf-name").first()).toHaveAttribute("data-id", "tr_8e4c")
  await expect(evidence(page)).toContainText("DEADLINE_EXCEEDED")
  await button(page, "Highest cost").click()
  await expect(evidence(page)).toContainText("$0.19224")
  await expect(evidence(page)).toContainText("18,240 in")
  await button(page, "Inspect error").click()
  await expect(evidence(page)).toContainText("ferry.lookup")
  await button(page, "Compare").click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toContainText("+5.23 s")
  await expect(dialog).toContainText("+$0.17208")
  await expect(dialog).toContainText("Gull Island")
  await button(page, "Open baseline").click()
  await expect(evidence(page)).toContainText("55 minutes")
  await button(page, "Evaluate").click()
  await expect(button(page, "Save evaluation")).toBeDisabled()
  await page.getByRole("radio", { name: "Good" }).click()
  await page.getByLabel("Review note").fill("<b>Confirmed</b>")
  await button(page, "Save evaluation").click()
  await expect(page.locator(".lf-mark")).toHaveText("Good · <b>Confirmed</b>")
  await button(page, /Evaluated/).click()
  await expect(page.locator(".lf-name")).toHaveCount(1)
  await button(page, "Clear").click()
  await button(page, /tr_8e4c/).click()
  await expect(page.locator(".lf-mark")).toHaveCount(0)
})
test("inspect a middle timeline row by keyboard, return to trigger and navigate the tree", async ({
  page,
}) => {
  const timeline = button(page, "Timeline")
  await timeline.press("Enter")
  await page.getByLabel("Filter spans").fill("shuttle")
  await expect(page.locator(".limo-trace-row")).toHaveCount(4)
  await page.getByLabel("Filter spans").fill("")
  const row = page.locator(".limo-trace-row").filter({ hasText: "shuttle.routes" })
  await row.focus()
  await row.press("ArrowUp")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("Enter")
  await expect(timeline).toBeFocused()
  await expect(evidence(page)).toContainText("shuttle.routes")
  await page
    .getByRole("treeitem", { name: /Compose reply/ })
    .last()
    .click()
  await expect(evidence(page)).toContainText("atlas-pro")
  await button(page, "Evaluate").press("Enter")
  await page.keyboard.press("Escape")
  await expect(button(page, "Evaluate")).toBeFocused()
})
test("staged filters, clearing an empty result and a metric mark open the correct run", async ({
  page,
}) => {
  await button(page, "Filters").click()
  await page.getByLabel("Filter 1 value").fill("atlas-pro")
  await page.keyboard.press("Escape")
  await expect(button(page, "Filters")).toBeFocused()
  await button(page, "Filters").click()
  await expect(page.getByLabel("Filter 1 value")).toHaveValue("")
  await page.getByLabel("Filter 1 field").selectOption("tool")
  await page.getByLabel("Filter 1 value").fill("ferry")
  await button(page, "Apply filters").click()
  await expect(page.locator(".lf-name")).toHaveCount(2)
  await button(page, "Metrics").click()
  await page.getByRole("radio", { name: "Tokens" }).click()
  await page.locator(".limo-chart-bar").first().click()
  await expect(page.locator(".lf-meta")).toContainText("tr_71bf")
  await search(page).fill("impossible")
  await expect(button(page, "Metrics")).toBeDisabled()
  await button(page, "Reset filters").click()
  await expect(search(page)).toBeFocused()
  await expect(page.locator(".lf-name")).toHaveCount(10)
})
test("no critical accessibility or contrast failures in either theme", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") await button(page, "Switch to dark theme").click()
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.getTiming().iterations === 1)
          .map((a) => a.finished.catch(() => undefined)),
      ),
    )
    const { violations } = await new AxeBuilder({ page }).include(".lf-case").analyze()
    expect
      .soft(violations.map((v) => [v.id, v.nodes.slice(0, 2).map((n) => [n.target, n.failureSummary])]))
      .toEqual([])
  }
})
test.describe("compact explorer", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  for (const width of [320, 390, 768, 1024]) {
    test(width + "px touch, keyboard, filtered score and recovery", async ({ page }) => {
      await page.setViewportSize({ width, height: 768 })
      await fits(page)
      await button(page, "Highest cost").tap()
      await expect(evidence(page)).toContainText("Compose reply")
      await button(page, "Compare").tap()
      await fits(page)
      await page.keyboard.press("Escape")
      if (width < 951) await button(page, "Traces").tap()
      await fits(page)
      const cells = page.getByRole("gridcell")
      await cells.nth(1).focus()
      await page.keyboard.press("ArrowRight")
      const index = width < 471 ? 2 : 3
      if (index === 3) await page.keyboard.press("ArrowRight")
      await expect(cells.nth(index)).toBeFocused()
      await page.keyboard.press("ArrowDown")
      await page.keyboard.press("Enter")
      await expect(page.locator(".lf-meta")).toContainText("tr_71bf")
      if (width < 951) await button(page, "Traces").tap()
      await search(page).fill("Unrated")
      await button(page, /tr_8e4c/).tap()
      await button(page, "Evaluate").tap()
      await page.getByRole("radio", { name: "Poor" }).tap()
      await button(page, "Save evaluation").tap()
      await expect(search(page)).toBeFocused()
      await expect(page.getByText(/Saved Poor for tr_8e4c/)).toBeVisible()
      await button(page, "Clear").tap()
      await button(page, /Evaluated/).tap()
      await button(page, /tr_8e4c/).tap()
      await expect(page.locator(".lf-mark")).toHaveText("Poor")
      await fits(page)
    })
  }
})

test("changes observation with keyboard focus, maintains a stable time scale and recovers from reversal", async ({
  page,
}) => {
  const bar = button(page, "Verify results, 260 ms")
  await bar.focus()
  await expect(page.locator(".lf-hover")).toContainText("Verify results")
  const graph = page.locator(".limo-flame ol")
  const before = await graph.boundingBox()
  await bar.press("Enter")
  await expect(evidence(page)).toContainText("Verify results")
  await button(page, "Highest cost").click()
  await button(page, "Inspect error").click()
  await expect(evidence(page)).toContainText("DEADLINE_EXCEEDED")
  await expect(bar).toHaveAttribute("aria-pressed", "false")
  await expect.poll(() => graph.boundingBox()).toEqual(before)
  await page.locator(".limo-flame summary").click()
  await expect(page.getByRole("table", { name: "Observation timing" })).toContainText("5000")
})
test("keeps review notes readable with enlarged text and mirrored keyboard navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 700 })
  await page.evaluate(() => {
    document.documentElement.dir = "rtl"
    document.documentElement.style.fontSize = "125%"
  })
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await button(page, "Evaluate").click()
  await page.getByRole("radio", { name: "Good" }).click()
  await page.getByLabel("Review note").fill("LongReview".repeat(60))
  await button(page, "Save evaluation").click()
  await expect(page.locator(".lf-mark")).toHaveText("Good · " + "LongReview".repeat(60))
  await fits(page)
  await button(page, "Traces").click()
  const cells = page.getByRole("gridcell")
  await cells.first().focus()
  await page.keyboard.press("ArrowLeft")
  await expect(cells.nth(1)).toBeFocused()
  await fits(page)
})
