import { expect, test, type Page, type Locator } from "@playwright/test"
const integrated = process.env.GRANOLA_INTEGRATED === "1"
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
async function open(page: Page, lang = "en") {
  await page.route("https://api.github.com/**", (r) => r.fulfill({ json: { stargazers_count: 0 } }))
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia() {
          document.body.dataset.mic = "requested"
          throw Error("unexpected mic")
        },
      },
    })
  })
  await page.goto(
    (integrated ? "/" : "/site/cases/granola/preview.html") +
      "?lang=" +
      lang +
      (integrated ? "#/cases" : ""),
  )
  if (integrated) await page.getByRole("link", { name: "Granola", exact: true }).first().click()
  await expect(page.locator(".gn-case")).toBeVisible()
}
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const items = [
          ...document.querySelectorAll<HTMLElement>(
            ".gn-case,.gn-head,.gn-brand,.gn-transport,.gn-layout,.gn-page,.gn-brief,.gn-lines,.gn-row,.gn-tasks,.gn-dialog,.gn-tabs,.gn-library,.gn-case button,.gn-dialog button",
          ),
        ]
        const issues = items
          .filter((el) => el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          .map((e) => e.className)
        if (
          document.body.scrollWidth > innerWidth ||
          document.documentElement.scrollHeight > innerHeight + 1
        )
          issues.push("document")
        if (document.body.dataset.mic) issues.push("mic")
        return issues
      }),
    )
    .toEqual([])
}
async function hit(el: Locator) {
  await el.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      el.evaluate((node) => {
        const rect = node.getBoundingClientRect()
        return (
          rect.top >= 0 &&
          rect.bottom <= innerHeight &&
          rect.left >= 0 &&
          rect.right <= innerWidth &&
          [0.2, 0.5, 0.8].every((x) =>
            node.contains(
              document.elementFromPoint(rect.left + rect.width * x, rect.top + rect.height / 2),
            ),
          )
        )
      }),
    )
    .toBe(true)
  await el.tap()
}
test("corrects the exact cited line, returns by keyboard and reverses edits", async ({ page }) => {
  await open(page)
  const btn = (name: string) => button(page, name)
  const source = btn("Source 00:32")
  await source.press("Enter")
  const correct = btn("Correct 00:32")
  await expect(correct).toBeFocused()
  await correct.press("Enter")
  const input = page.getByRole("dialog").getByRole("textbox")
  await input.fill("  ")
  await btn("Save").click()
  await expect(page.getByRole("alert")).toBeVisible()
  await input.fill("Meet at the buoy on Saturday.")
  await btn("Save").click()
  await expect(correct).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(source).toBeFocused()
  await btn("Update summary").click()
  await expect(page.getByRole("heading", { name: "AI summary" })).toBeFocused()
  await expect(page.getByText("Meet at the buoy on Saturday.", { exact: true })).toHaveCount(2)
  await btn("Undo 00:32").click()
  await btn("Update summary").click()
  await expect(page.getByText(/Friday’s walk/)).toBeVisible()
  await btn("Privacy").click()
  await expect(page.getByRole("dialog")).toContainText("microphone")
  await page.keyboard.press("Escape")
  await expect(btn("Privacy")).toBeFocused()
  await fits(page)
})
test("does not leak state across meetings, resumes at the next timestamp", async ({ page }) => {
  await open(page)
  const btn = (name: string) => button(page, name)
  await btn("Night walk").click()
  await expect(btn("Generate")).toBeDisabled()
  await btn("Start").click()
  await btn("Simulate disconnect").click()
  await expect(page.getByRole("alert")).toBeVisible()
  await btn("Reconnect").click()
  await expect(btn("Correct 00:08")).toBeVisible()
  await btn("Pause").click()
  await btn("Next line").click()
  await btn("Generate").click()
  await expect(btn("Source 00:42")).toBeVisible()
  await btn("Pier 7 field review").click()
  await expect(btn("Source 00:42")).toHaveCount(0)
  await btn("Night walk").click()
  await btn("Next line").click()
  await expect(page.locator(".gn-state")).toContainText("Complete")
  await expect(page.locator(".gn-state")).toBeFocused()
  await fits(page)
})
test.describe("touch with reduced motion", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  for (const width of [320, 390, 768, 1024, 1440])
    test("works at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 480 : width === 390 ? 667 : 900 })
      await open(page, "zh-CN")
      const btn = (name: string) => button(page, name)
      await fits(page)
      await hit(btn("模拟断开"))
      await fits(page)
      await hit(btn("重新连接"))
      await hit(btn("暂停"))
      const note = page.getByRole("textbox", { name: "我的笔记" })
      await note.fill("Keep the ramp dry")
      await hit(btn("更新摘要"))
      await hit(btn("来源 01:16"))
      await expect(btn("纠正 01:16")).toBeFocused()
      await hit(btn("返回来源链接"))
      await hit(btn("编辑任务 01:16"))
      const dialog = page.getByRole("dialog")
      await dialog.getByRole("textbox").fill("Print both maps")
      await dialog.getByRole("combobox").selectOption("2")
      await fits(page)
      await hit(btn("保存"))
      await expect(btn("编辑任务 01:16")).toContainText("Jo")
      await page.getByRole("checkbox", { name: "Print both maps" }).tap()
      await page.locator(".site-language select").selectOption("en")
      await expect(note.or(page.getByRole("textbox", { name: "My notes" }))).toHaveText("Keep the ramp dry")
      await hit(btn("Next line"))
      await hit(btn("Update summary"))
      await expect(page.getByRole("checkbox", { name: "Print both maps" })).toBeChecked()
      await hit(btn("Source 01:16"))
      await hit(btn("Correct 01:16"))
      await dialog.getByRole("textbox").fill("M".repeat(500))
      await hit(btn("Save"))
      await hit(btn("Back to source link"))
      await hit(btn("Source 01:16"))
      await expect(btn("Correct 01:16")).toBeInViewport({ ratio: 1 })
      await hit(btn("Undo 01:16"))
      await hit(btn("Back to source link"))
      await hit(btn("Edit task 01:16"))
      await hit(btn("Cancel"))
      await hit(btn("Reset task 01:16"))
      if (width <= 1080) await hit(btn("Meetings"))
      await page.getByRole("textbox", { name: "Search meetings" }).fill("zzzz")
      await expect(page.getByText("No matching meetings")).toBeVisible()
      await hit(btn("Clear search"))
      await hit(btn("Night walk"))
      await fits(page)
    })
})
if (integrated)
  test("source opens LiveTranscript separately and Linear still renders", async ({ page }) => {
    await open(page, "zh-CN")
    await button(page, "源码").click()
    await expect(page.getByRole("region", { name: "GranolaCase.tsx" })).toBeVisible()
    const [tab] = await Promise.all([
      page.waitForEvent("popup"),
      page.locator('.case-references a[href$="/LiveTranscript"]').click(),
    ])
    await expect(tab).toHaveURL(/lang=zh-CN#\/components\/LiveTranscript/)
    await tab.close()
    await page.keyboard.press("Escape")
    await page.goto("/?lang=en#/cases/linear")
    await expect(page.locator(".relay-list")).toBeVisible()
  })
test("keeps a short cited sentence and controls visible at 320 with wider text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 })
  await open(page)
  await page.addStyleTag({
    content:
      ".gn-case, .gn-dialog, .gn-case .limo-button,.gn-dialog .limo-button{--limo-font: Verdana, sans-serif;letter-spacing:.3px}",
  })
  const btn = (name: string) => button(page, name)
  await btn("Source 00:32").click()
  const row = page.locator(".gn-lines article[data-active]")
  await expect(row).toBeInViewport({ ratio: 1 })
  await expect(btn("Correct 00:32")).toBeFocused()
  await expect(page.locator('[data-source="1"]')).toHaveAttribute("aria-current", "location")
  await btn("Back to source link").click()
  await expect(btn("Source 00:32")).toBeFocused()
  await btn("Edit task 01:16").click()
  await expect(btn("Cancel")).toBeInViewport({ ratio: 1 })
  await expect(btn("Save")).toBeInViewport({ ratio: 1 })
  await fits(page)
  await page.keyboard.press("Escape")
  await expect(btn("Edit task 01:16")).toBeFocused()
  await btn("Jump to summary").click()
  await expect(page.getByRole("heading", { name: "AI summary" })).toBeFocused()
  await page.setViewportSize({ width: 1024, height: 600 })
  await btn("Transcript").click()
  await expect(btn("Correct 01:47")).toBeFocused()
  await fits(page)
})
test("interrupts a connection banner and restores focus with forced colors", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 667 })
  await open(page)
  const btn = (name: string) => button(page, name)
  await page.evaluate(() => {
    const target = document.querySelector(".gn-head")!.nextElementSibling!
    const samples: number[] = []
    Object.assign(window, { samples })
    const observer = new ResizeObserver(() => samples.push(target.getBoundingClientRect().height))
    observer.observe(target)
    Object.assign(window, { observer })
  })
  await btn("Simulate disconnect").click()
  await expect(btn("Reconnect")).toBeFocused()
  await page.waitForFunction(
    () => document.querySelector(".gn-head + .limo-adaptive")!.getBoundingClientRect().height > 0,
  )
  await btn("Reconnect").press("Enter")
  await btn("Pause").click()
  await expect(page.getByRole("alert")).toHaveCount(0)
  await expect
    .poll(() =>
      page.locator(".gn-head + .limo-adaptive").evaluate((el) => el.getBoundingClientRect().height),
    )
    .toBe(0)
  const heights = await page.evaluate(() => {
    const record = window as Window & typeof globalThis & { samples: number[]; observer: ResizeObserver }
    record.observer.disconnect()
    return record.samples
  })
  console.log("Connection banner", heights)
  expect(heights.some((n) => n > 0)).toBe(true)
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await page.evaluate(() => (document.documentElement.dir = "rtl"))
  await btn("Transcript").click()
  await expect(btn("Correct 01:47")).toBeFocused()
  await fits(page)
  await btn("Meetings").click()
  await btn("Night walk").click()
  await btn("Transcript").click()
  await expect(page.getByRole("heading", { name: "Transcript" })).toBeFocused()
  await btn("Next line").click()
  await btn("Next line").click()
  await btn("Next line").click()
  await expect(page.locator(".gn-state")).toBeFocused()
  await fits(page)
})
