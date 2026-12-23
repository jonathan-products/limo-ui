import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
const entry = "/site/cases/stack-ai/preview.html"

test.beforeEach(async ({ page }) => {
  await page.goto(entry)
  await expect(button(page, "Analyze feedback")).toBeVisible()
  await page.evaluate(async () => {
    await document.fonts.ready
  })
})

test("adds a source, edits, connects, runs, fails and retries locally", async ({ page }) => {
  const click = (name: string) => button(page, name).click()
  await click("Add node")
  await page.getByRole("menuitem", { name: "Text input" }).click()
  await page.getByLabel("Node name").fill("Requests")
  await page.getByLabel("Input text").fill("More templates. Less noise.")
  await click("Connect from Requests")
  await click("Analyze feedback")
  await expect(button(page, "Disconnect Requests")).toBeVisible()
  await click("Reset zoom")
  for (const card of await page.locator(".sa-card").all())
    await expect(card).toBeInViewport({ ratio: 0.99 })
  await page.getByRole("switch").click()
  await click("Run workflow")
  await expect(button(page, "Stop run")).toBeVisible()
  await expect(page.getByRole("alert")).toContainText("timed out")
  await page.screenshot({ path: test.info().outputPath("failed.png"), fullPage: true })
  await click("Retry")
  const preview = page.getByRole("region", { name: "Output preview" })
  await expect(preview).toContainText("More templates.")
  await expect(preview).not.toContainText("Less noise.")
  await expect(page.getByText("Run complete", { exact: true })).toBeVisible()
  await page.screenshot({ path: test.info().outputPath("results.png"), fullPage: true })
})

test("stopping preserves completed outputs and prevents later steps from advancing", async ({ page }) => {
  await page.clock.install()
  await button(page, "Run workflow").click()
  const trace = page.getByRole("region", { name: "Run trace" })
  for (let i = 0; i < 4; i++) await page.clock.runFor(400)
  const output = page.getByRole("region", { name: "Output preview" })
  await expect(output).toContainText("Weekly brief")
  await button(page, "Stop run").click()
  await expect(page.getByText("Run stopped", { exact: true })).toBeVisible()
  await page.clock.runFor(2000)
  await expect(trace.getByRole("button", { name: /Complete$/ })).toHaveCount(4)
  await expect(trace.getByRole("button", { name: "Review queue Pending" })).toBeVisible()
  await expect(output).toContainText("Weekly brief")
  await expect(output).not.toContainText("Review queue")

  await button(page, "Run workflow").click()
  await expect(output).toHaveCount(0)
  await expect(trace.getByRole("button", { name: /Complete$/ })).toHaveCount(0)
})

test("drag keeps edges attached and arrow keys keep focus in view", async ({ page }) => {
  const card = button(page, "Customer notes")
  const edge = page.locator("[data-edge]").first()
  const before = await edge.getAttribute("d")
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + 50, box.y + 50)
  await page.mouse.down()
  await page.mouse.move(box.x + 50, box.y + 80)
  const mid = await edge.getAttribute("d")
  expect(mid).not.toBe(before)
  expect((await card.boundingBox())!.y).toBeCloseTo(box.y + 30, 0)
  await page.mouse.move(box.x + 50, box.y + 60)
  await page.mouse.up()
  expect(await edge.getAttribute("d")).not.toBe(mid)
  expect((await card.boundingBox())!.y).toBeCloseTo(box.y + 10, 0)
  await button(page, "Zoom in").click()
  await card.focus()
  for (let i = 0; i < 35; i++) await page.keyboard.press("ArrowDown")
  await expect(card).toBeInViewport({ ratio: 0.99 })
  await expect(card).toBeFocused()
})

test("cancel, duplicate and abandoned connections leave the graph intact", async ({ page }) => {
  const port = button(page, "Connect from Customer notes")
  await port.press("Enter")
  await button(page, "Analyze feedback").press("Enter")
  await expect(page.getByText("Already connected.")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(port).toBeFocused()
  await port.press("Space")
  await button(page, "Run workflow").click()
  await button(page, "Stop run").click()
  await expect(port).toHaveAttribute("aria-pressed", "false")
  await expect(page.getByText(/4 connections/)).toBeVisible()
})

test("light theme is accessible and reduced motion preserves keyboard movement", async ({ page }) => {
  await page.screenshot({ path: test.info().outputPath("desktop.png"), fullPage: true })
  const violations = (
    await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()
  ).violations
  expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
  await page.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
  await page.locator("html").evaluate((el) => el.setAttribute("dir", "rtl"))
  const card = button(page, "Analyze feedback")
  const before = (await card.boundingBox())!
  await card.press("ArrowLeft")
  await expect.poll(async () => (await card.boundingBox())!.x).toBeLessThan(before.x)
  await expect(card).toBeFocused()
  await expect(card).toHaveCSS("transition-duration", "0s, 0s")
})

test.describe("touch layout", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, colorScheme: "dark" })
  test("all initial nodes fit and tap connections work in dark mode", async ({ page }) => {
    await page.screenshot({ path: test.info().outputPath("mobile.png"), fullPage: true })
    for (const card of await page.locator(".sa-card").all())
      await expect(card).toBeInViewport({ ratio: 0.99 })
    await button(page, "Connect from Usage report").tap()
    await button(page, "Weekly brief").tap()
    await expect(button(page, "Disconnect Usage report")).toBeVisible()
    await page.getByLabel("Node name").fill("长标签".repeat(16))
    for (const width of [364, 224]) {
      await page.setViewportSize({ width, height: 800 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  })
})
