import { test, expect, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })
const field = (page: Page) => page.getByRole("textbox", { name: "Research question" })
async function ask(page: Page, text: string) {
  await field(page).fill(text)
  await field(page).press("Enter")
}
test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  await page.goto("/#/cases")
  await page.getByRole("link", { name: "Perplexity", exact: true }).click()
  await expect(page.getByRole("table")).toBeVisible()
})
for (const width of [320, 768, 1024, 1440]) {
  test(`keeps citations with their claims and exposes related questions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: width === 320 ? 740 : 900 })
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    const citations = page.locator(".quarry-report p [data-record]")
    await expect(citations).toHaveCount(3)
    for (const citation of await citations.all()) {
      const offset = await citation.evaluate((node) => {
        let text = node.previousSibling
        while (text && !text.textContent?.trim()) text = text.previousSibling
        if (!(text instanceof Text)) throw new Error("Missing text before citation")
        const end = text.data.trimEnd().length
        const range = new Range()
        range.setStart(text, end - 1)
        range.setEnd(text, end)
        const last = range.getBoundingClientRect()
        const mark = node.querySelector("button")!.getBoundingClientRect()
        return Math.abs((last.top + last.bottom - mark.top - mark.bottom) / 2)
      })
      expect.soft(offset, (await citation.getAttribute("data-record")) ?? "").toBeLessThan(8)
    }
    const scroll = page.locator(".quarry-scroll")
    if (width >= 1024) {
      const heading = page.getByRole("heading", { name: "Related questions" })
      await expect
        .poll(async () => {
          const title = (await heading.boundingBox())!
          const readingArea = (await scroll.boundingBox())!
          return readingArea.y + readingArea.height - title.y - title.height
        })
        .toBeGreaterThan(4)
    } else {
      const target = (width === 320 ? citations.first() : citations.last()).getByRole("button")
      await target.press("Enter")
      await page.getByText("Preview source", { exact: true }).click()
      await button(page, "Back to claim").press("Enter")
      await expect(target).toBeFocused()
      await expect(target).toBeInViewport({ ratio: 1 })
      expect(await target.evaluate((el) => el.matches(":focus-visible"))).toBe(true)
      // Assert focus immediately, then finish dismissing the sheet before the next gesture.
      await expect(page.locator(".quarry-sheet")).toHaveCount(0)
    }
    await scroll.evaluate((el) => (el.scrollTop = el.scrollHeight))
    const questions = page.locator(".quarry-related button")
    await expect(questions).toHaveCount(3)
    const links = await questions.all()
    // A trial click can scroll its target. Check all three positions before any pointer action.
    for (const question of links) await expect(question).toBeInViewport({ ratio: 1 })
    for (const question of links) await question.click({ trial: true })
    await questions.last().click()
    await expect(button(page, "Stop research")).toBeVisible()
  })
}
test("restores a cited passage across history, with a stable original target", async ({ page }) => {
  const moss = button(page, /Citation 2: Moss/)
  await moss.focus()
  await moss.press("Enter")
  await page.getByText("Preview source", { exact: true }).click()
  await expect(page.getByRole("region", { name: "Selected passage" })).toContainText("54 minutes")
  await button(page, "Data handling rules").click()
  await expect(page.getByRole("list", { name: "Example sources" })).not.toContainText("Moss")
  await button(page, "AI tools for design").click()
  await button(page, "Back to claim").click()
  await expect(moss).toBeFocused()
})
test("returns to the original table citation after another turn and a history switch", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 })
  await ask(page, "Nori price")
  const tables = page.getByRole("table", { name: "Tool comparison" })
  await expect(tables).toHaveCount(2)
  const nori = tables.first().getByRole("button", { name: /Citation 1: Nori/ })
  await nori.press("Enter")
  await page.getByText("Preview source", { exact: true }).click()
  await expect(page.getByRole("region", { name: "Source details" })).toContainText("Which AI tool")
  await tables.last().scrollIntoViewIfNeeded()
  await expect(nori).not.toBeInViewport()
  await button(page, "Data handling rules").click()
  await button(page, "AI tools for design").click()
  await button(page, "Back to claim").press("Enter")
  await expect(nori).toBeFocused()
  await expect(nori).toBeInViewport({ ratio: 1 })
  expect(await nori.evaluate((el) => el.matches(":focus-visible"))).toBe(true)
})
test("pauses between steps, retains drafts, and hands focus back on completion", async ({ page }) => {
  await ask(page, "Moss vs Kite, which saves the most time?")
  await expect(page.getByText("1 of 3 complete")).toBeVisible()
  await button(page, "Stop research").click()
  await field(page).fill("keep this")
  await button(page, "Data handling rules").click()
  await button(page, /AI tools for design/).click()
  await expect(field(page)).toHaveValue("keep this")
  const resume = button(page, "Resume research")
  await resume.press("Enter")
  const latest = page.getByRole("article").last()
  await expect(latest.getByRole("table")).toBeVisible()
  await expect(latest.getByRole("button", { name: "Research complete" })).toBeFocused()
  await expect(latest.locator(".quarry-lead")).toContainText("Kite")
  await expect(latest.locator("h2")).toBeInViewport()
})
test("retries a restricted question without deleting later answers", async ({ page }) => {
  await page.getByRole("combobox", { name: "Search scope" }).click()
  await page.getByRole("option", { name: "Pilot logs" }).click()
  await ask(page, "Can we use client files?")
  await expect(button(page, "Search all sources")).toBeVisible()
  await expect(page.getByRole("list", { name: "Example sources" })).toHaveCount(0)
  await expect(page.getByText("No records matched this question and scope.")).toBeVisible()
  await ask(page, "Moss price")
  await expect(page.getByRole("table")).toHaveCount(2)
  await field(page).fill("draft")
  await button(page, "Search all sources").click()
  await expect(page.getByRole("article")).toHaveCount(4)
  await expect(
    page
      .getByRole("article")
      .last()
      .getByRole("button", { name: /Citation 1: Data handling/ }),
  ).toBeVisible()
  await expect(page.getByRole("table")).toHaveCount(2)
  await expect(field(page)).toHaveValue("draft")
  await button(page, /Citation 2: Moss/)
    .first()
    .click()
  await page.getByText("Preview source", { exact: true }).click()
  await expect(page.getByRole("region", { name: "Source details" })).toContainText("Which AI tool")
})
test("changes the cost basis without changing source figures or other threads", async ({ page }) => {
  await page.getByRole("radio", { name: "Per seat" }).click()
  await expect(page.getByRole("table")).toContainText("$18")
  await button(page, "Eight-seat budget").click()
  await expect(page.getByRole("table")).toContainText("$144")
  await button(page, "AI tools for design").click()
  await expect(page.getByRole("table")).toContainText("$18")
  await expect(
    new AxeBuilder({ page })
      .include(".quarry")
      .analyze()
      .then((r) => r.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])),
  ).resolves.toEqual([])
})
test("host source drawer does not reset a draft", async ({ page }) => {
  await field(page).fill("draft remains")
  await button(page, "Source").click()
  await expect(page.getByRole("dialog", { name: "Source code" })).toContainText("PerplexityCase.tsx")
  await page.keyboard.press("Escape")
  await expect(button(page, "Source")).toBeFocused()
  await expect(field(page)).toHaveValue("draft remains")
})
test.describe("touch", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
  })
  test("reveals consecutive previews on a short screen and returns to the right claim", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 460 })
    await button(page, "Show sources").tap()
    const sheet = page.getByRole("dialog", { name: "Source library" })
    await sheet.getByRole("button", { name: "Preview Data handling rules" }).tap()
    await sheet.getByRole("button", { name: "Preview Pilot budget & rollout" }).tap()
    const passage = sheet.getByRole("region", { name: "Selected passage" })
    await expect(passage).toBeInViewport({ ratio: 0.95 })
    await sheet.getByRole("button", { name: "Back to claim" }).tap()
    await expect(button(page, /Citation 4: Pilot/)).toBeFocused()
    await expect(button(page, /Citation 4: Pilot/)).toBeInViewport()
  })
  test("supports narrow zoom, long titles, history and composition", async ({ page }) => {
    await button(page, "Open history").tap()
    await button(page, "New research").tap()
    await field(page).fill("Nori " + "x".repeat(215))
    await field(page).dispatchEvent("keydown", { key: "Enter", isComposing: true })
    await expect(button(page, "Start research")).toBeVisible()
    await button(page, "Start research").tap()
    await expect(page.getByRole("table")).toBeVisible()
    for (const width of [390, 320, 224]) {
      await page.setViewportSize({ width, height: 660 })
      await page.emulateMedia({ forcedColors: "active" })
      await page.evaluate(() => (document.documentElement.dir = "rtl"))
      expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
      expect(
        await page.locator(".quarry-scroll").evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(1)
      await expect(field(page)).toBeInViewport()
    }
  })
})

test("redirects history selection mid-transition and settles immediately for reduced motion", async ({
  page,
}) => {
  const list = page.getByRole("navigation", { name: "Research history" }).locator("section")
  const offset = () => list.evaluate((el) => new DOMMatrix(getComputedStyle(el, "::before").transform).m42)
  const start = await offset()
  const result = await list.evaluate(async (el) => {
    const rows = el.querySelectorAll("button")
    const end = rows[2].offsetTop
    rows[2].click()
    await Promise.resolve()
    const motion = el
      .getAnimations({ subtree: true })
      .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
    if (!motion) throw new Error("History indicator did not transition")
    motion.pause()
    motion.currentTime = Number(motion.effect?.getTiming().duration) / 2
    const middle = new DOMMatrix(getComputedStyle(el, "::before").transform).m42
    rows[0].click()
    return { middle, end }
  })
  expect(result.middle).toBeGreaterThan(start)
  expect(result.middle).toBeLessThan(result.end)
  await expect.poll(offset).toBe(start)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await button(page, "Data handling rules").click()
  expect(await offset()).toBe(result.end)
})
