import { expect, test, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
const entry = "/#/cases/stack-ai"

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
    const main = page.locator("main")
    expect(await main.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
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

test("pans, resets, aligns a box selection without erasing stopped evidence", async ({ page }) => {
  const card = button(page, "Customer notes")
  const view = page.locator(".sa-viewport")
  const frame = (await view.boundingBox())!
  const before = (await card.boundingBox())!
  await page.mouse.move(frame.x + 25, frame.y + 30)
  await page.mouse.down()
  await page.mouse.move(frame.x + 85, frame.y + 60)
  await page.mouse.up()
  expect((await card.boundingBox())!.x).toBeCloseTo(before.x + 60, 0)
  await button(page, "Reset zoom").click()
  await expect.poll(async () => (await card.boundingBox())!.x).toBeCloseTo(before.x, 0)
  await button(page, "Run workflow").click()
  await expect(button(page, "Customer notes Complete")).toBeVisible()
  await button(page, "Stop run").click()
  await button(page, "Box select").click()
  await page.mouse.move(frame.x + 4, frame.y + 4)
  await page.mouse.down()
  await page.mouse.move(frame.x + frame.width / 3, frame.y + frame.height - 5)
  await page.mouse.up()
  await page.screenshot({ path: test.info().outputPath("group.png") })
  await button(page, "Arrange in row").click()
  await page.getByRole("radio", { name: "Results" }).click()
  await expect(button(page, "Customer notes Complete")).toBeVisible()
  await expect(page.getByText("Run stopped", { exact: true })).toBeVisible()
})

test("search adds by keyboard, tests a single node and locates a failure", async ({ page }) => {
  await page.getByRole("radio", { name: "Test data" }).click()
  await page.screenshot({ path: test.info().outputPath("test-data.png"), animations: "disabled" })
  await button(page, "Add node").click()
  const search = page.getByLabel("Search nodes")
  await search.fill("missing")
  await expect(page.getByText(/No matching nodes/)).toBeVisible()
  await search.fill("Text input")
  await search.press("Enter")
  await expect(page.getByLabel("Node name")).toHaveValue("Text input 6")
  await button(page, "Test step").click()
  await expect(page.getByRole("region", { name: "Output preview" })).toContainText(
    "Enter a new observation.",
  )
  await button(page, "Analyze feedback").click()
  await page.getByRole("switch").click()
  await button(page, "Test step").click()
  await button(page, "Locate").click()
  await expect(button(page, "Analyze feedback")).toBeFocused()
  await button(page, "Retry").click()
  await expect(page.getByText("3 of 3 complete")).toBeVisible()
  await page.screenshot({ path: test.info().outputPath("step.png"), animations: "disabled" })
})

test("drags a port to a card with a live wire and no accidental second connection", async ({ page }) => {
  const port = button(page, "Connect from Usage report")
  const target = button(page, "Weekly brief")
  const a = (await port.boundingBox())!,
    b = (await target.boundingBox())!
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
  await page.mouse.down()
  await page.mouse.move(a.x + 55, a.y - 20)
  await expect(page.locator(".sa-wire path")).toHaveAttribute("d", /^M/)
  await page.mouse.move(b.x + 40, b.y + 40)
  await expect(target).toHaveCSS("outline-style", "dashed")
  await page.screenshot({ path: test.info().outputPath("wire.png") })
  await page.mouse.up()
  await expect(button(page, "Disconnect Usage report")).toBeVisible()
  await expect(port).toHaveAttribute("aria-pressed", "false")
  await expect(target).not.toHaveCSS("outline-style", "dashed")
  await expect(page.locator(".sa-wire path")).not.toHaveAttribute("d", /^M/)
})

test("keyboard users can extend a selection, cancel and align", async ({ page }) => {
  const card = button(page, "Customer notes")
  await card.press("Shift+Enter")
  await expect(page.getByText("2 selected")).toBeVisible()
  await expect(card).toBeFocused()
  await card.press("Escape")
  await expect(page.getByText("2 selected")).toHaveCount(0)
  await card.press("Shift+Enter")
  await button(page, "Arrange in column").press("Enter")
  expect((await card.boundingBox())!.x).toBeCloseTo(
    (await button(page, "Analyze feedback").boundingBox())!.x,
    0,
  )
})

test("switches language in-place, preserves authored data and localizes errors and results", async ({
  page,
}) => {
  const language = page.locator(".site-language select")
  await page.getByLabel("Node name").fill("My edited step")
  await language.selectOption("zh-CN")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await expect(page).toHaveURL(/\?lang=zh-CN#\/cases\/stack-ai$/)
  await expect(page.getByLabel("节点名称")).toHaveValue("My edited step")
  await expect(page.getByRole("button", { name: "客户反馈", exact: true })).toBeVisible()
  await expect(page.getByLabel("提示词")).toHaveValue("本周主要发现：\n{{input}}")
  await page.getByRole("switch").click()
  await button(page, "运行工作流").click()
  await expect(page.getByRole("alert")).toContainText("本地模拟超时")
  await button(page, "重试").click()
  const output = page.getByRole("region", { name: "输出预览" })
  await expect(output).toContainText("团队希望使用共享收件箱。")
  await expect(output).not.toContainText("他们难以追踪")
  await expect(page.getByText("运行已完成", { exact: true })).toBeVisible()
  await page.screenshot({ path: test.info().outputPath("results-zh-CN.png"), fullPage: true })
  await language.selectOption("en")
  await expect(page.getByRole("region", { name: "Output preview" })).toContainText(
    "团队希望使用共享收件箱。",
  )
  await page.getByRole("radio", { name: "Configure" }).click()
  await expect(page.getByLabel("Node name")).toHaveValue("My edited step")
  await expect(page.getByLabel("Prompt")).toHaveValue("Key findings from this week:\n{{input}}")
})

test("opens a localized deep link and searches both Chinese and English node kinds", async ({ page }) => {
  await page.goto("/?lang=zh-CN#/cases/stack-ai")
  await expect(page.getByRole("button", { name: "分析反馈", exact: true })).toBeVisible()
  await button(page, "添加节点").click()
  await page.getByLabel("搜索节点").fill("文本")
  await expect(page.getByRole("menuitem", { name: "文本输入" })).toBeVisible()
  await page.getByLabel("搜索节点").fill("Text input")
  await page.getByRole("menuitem", { name: "文本输入" }).click()
  await expect(page.getByLabel("节点名称")).toHaveValue(/^文本输入 \d+$/)
})
