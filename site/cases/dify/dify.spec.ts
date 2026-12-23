import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
const integrated = process.env.DIFY_INTEGRATED === "1"
async function open(page: Page, locale = "en") {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  await page.goto(
    (integrated ? "/" : "/site/cases/dify/preview.html") +
      "?lang=" +
      locale +
      (integrated ? "#/cases" : ""),
  )
  if (integrated) await page.getByRole("link", { name: "Dify", exact: true }).first().click()
  await expect(page.locator(".pf-case")).toBeVisible()
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })
const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true })
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const root = document.querySelector(".pf-case")!
        return [
          ...document.querySelectorAll<HTMLElement>(
            ".pf-layout,.pf-output,.pf-hit,.pf-library,.pf-form,.pf-footer,.pf-head,.pf-pair,.pf-submit,.pf-drawer",
          ),
        ]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className)
          .concat(
            root.getBoundingClientRect().bottom > innerHeight + 1 ||
              document.body.scrollWidth > innerWidth ||
              document.body.scrollHeight > innerHeight + 1 ||
              document.documentElement.scrollHeight > innerHeight + 1
              ? "page"
              : ([] as string[]),
          )
      }),
    )
    .toEqual([])
}

test("explains terms, switches to the prior score and protects a changed query", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  const inspect = button(page, "Why this matched · Inspect result 2")
  await inspect.press("Enter")
  const detail = page.getByRole("dialog")
  await expect(detail).toContainText("gift → present")
  await expect(detail).toContainText("65%")
  await page.keyboard.press("Escape")
  await expect(inspect).toBeFocused()
  await button(page, "Compare").click()
  await expect(page.getByText("+15 pp")).toBeVisible()
  await button(page, /^Inspect chunk 2 Baseline · \d+%$/).click()
  await expect(detail).toContainText("50%")
  await page.keyboard.press("Escape")
  await page.getByRole("slider", { name: "Score threshold" }).press("End")
  const query = field(page, "Test query")
  await query.fill("gift galaxy")
  await query.press("Control+Enter")
  await expect(page.getByText("No matching chunks")).toBeVisible()
  await expect(page.locator(".pf-output")).toBeFocused()
  await query.fill("")
  await expect(button(page, "Lower threshold and retry")).toHaveCount(0)
  await button(page, /^Restore test #3 /).click()
  await button(page, "Lower threshold and retry").click()
  await expect(page.getByText("No matching chunks")).toHaveCount(0)
  await expect(page.getByRole("slider", { name: "Score threshold" })).toHaveAttribute("aria-valuenow", "0")
  await button(page, /^Restore test #1 /).click()
  await expect(page.getByRole("radio", { name: "Keyword" })).toBeChecked()
  await fits(page)
})
test("preview, cancel, publish, re-split and inspect the old version", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await open(page)
  await button(page, "Add document").click()
  await field(page, "Source text").fill("ribbon wraps\nfold packing paper\n\nlinen inserts")
  const chunks = page.locator(".pf-hit")
  await expect(chunks).toHaveCount(2)
  await page.getByRole("radio", { name: "Line", exact: true }).click()
  await expect(chunks).toHaveCount(3)
  await button(page, "Start indexing").click()
  await button(page, "Cancel indexing").click()
  await button(page, "Start indexing").press("Enter")
  await expect(button(page, "Cancel indexing")).toBeFocused()
  await expect(page.getByText(/Index updated/)).toBeVisible()
  await expect(button(page, "Test this index")).toBeFocused()
  await button(page, "Back to test").click()
  await field(page, "Test query").fill("ribbon")
  await button(page, "Run test").click()
  await expect(chunks).toHaveCount(1)
  await button(page, /^Holiday gift policy /).click()
  await page.getByRole("radio", { name: "Length", exact: true }).click()
  await page.getByRole("slider", { name: "Max length" }).press("Home")
  await expect(chunks).toHaveCount(2)
  await button(page, "Rebuild index").click()
  await expect(page.getByText(/Index updated/)).toBeVisible()
  await button(page, "Back to test").click()
  await button(page, "Run test").click()
  await button(page, "Compare").click()
  await button(page, /^Inspect chunk 1 Baseline · \d+%$/).click()
  await expect(page.getByRole("dialog")).toContainText("v1")
  await expect(page.locator(".pf-source[data-target=true]")).toHaveText(/ribbon wraps$/)
  await page.keyboard.press("Escape")
  await button(page, /^Inspect chunk 1 Selected · \d+%$/).click()
  await expect(page.getByRole("dialog")).toContainText("v2")
  await expect(page.locator(".pf-source[data-target=true]")).toContainText("fold packing paper")
  await fits(page)
})
test.describe("touch", () => {
  test.use({ hasTouch: true })
  test("narrow bilingual import, repair and test", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 320, height: 740 })
    await open(page, "zh-CN")
    await button(page, "打开知识库").tap()
    await button(page, "添加文档").tap()
    const start = button(page, "开始索引")
    await expect(start).toBeInViewport({ ratio: 1 })
    await field(page, "文档名称").fill("Demo station")
    await field(page, "原文").fill("!!!")
    await page.getByRole("radio", { name: "预览", exact: true }).tap()
    await start.tap()
    await expect(page.getByText(/未找到可检索的词/)).toBeVisible()
    await fits(page)
    await page.locator(".site-language select").selectOption("en")
    await page.getByRole("radio", { name: "Configure" }).tap()
    await expect(field(page, "Document name")).toHaveValue("Demo station")
    await expect(field(page, "Source text")).toHaveValue("!!!")
    await field(page, "Source text").fill("Oranges are packed in paper bags.")
    await button(page, "Retry indexing").tap()
    await expect(page.getByText(/Index updated/)).toBeVisible()
    await fits(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await button(page, "Back to test").tap()
    await page.getByRole("radio", { name: "Edit query" }).tap()
    await field(page, "Test query").fill("oranges")
    await button(page, "Run test").tap()
    await expect(page.locator(".pf-hit")).toContainText("Demo station")
    await fits(page)
  })
})
test("restores focus after closing and reversing a motion-enabled drawer", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 })
  await open(page)
  await page.evaluate(() => {
    const positions: number[] = []
    document.addEventListener("transitionrun", (event) => {
      const target = event.target
      if (
        !(target instanceof HTMLElement) ||
        !target.matches(".pf-drawer") ||
        event.propertyName !== "transform"
      )
        return
      const frame = () => {
        if (!target.isConnected || positions.length > 90) return
        positions.push(target.getBoundingClientRect().left)
        requestAnimationFrame(frame)
      }
      frame()
    })
    Object.assign(window, { positions })
  })
  const toggle = button(page, "Open library")
  await toggle.click()
  const positions = () => page.evaluate(() => (window as unknown as { positions: number[] }).positions)
  await expect.poll(async () => (await positions()).some((x) => x < -1 && x > -340)).toBe(true)
  await page.keyboard.press("Escape")
  await expect(toggle).toBeFocused()
  await toggle.press("Enter")
  await expect(page.getByRole("dialog")).toHaveCount(1)
  await expect
    .poll(() => page.getByRole("dialog").evaluate((node) => node.getBoundingClientRect().left))
    .toBe(0)
  await page.keyboard.press("Escape")
  await expect(toggle).toBeFocused()
})
test("narrow comparison keeps threshold signs with percentages", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 })
  await open(page)
  await button(page, "Compare").click()
  const params = page.locator(".pf-comparison > .pf-pair span")
  await expect(params).toHaveCount(2)
  const lines = await params.evaluateAll((nodes) =>
    nodes.map((el) => {
      const text = Array.from(el.childNodes).find((node) => node.textContent?.includes("≥")) as Text,
        range = document.createRange()
      range.setStart(text, text.data.indexOf("≥"))
      range.setEndAfter(el.lastChild!)
      return new Set([...range.getClientRects()].map((rect) => rect.top)).size
    }),
  )
  expect(lines).toEqual([1, 1])
})
test("retrieval results meet accessibility checks", async ({ page }) => {
  await open(page)
  await expect(button(page, "Gift returns Indexed · 3 chunks · v1")).toBeVisible()
  await expect(button(page, "Legacy return notes Failed")).toBeVisible()
  const report = await new AxeBuilder({ page })
    .include(".pf-case")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
})
