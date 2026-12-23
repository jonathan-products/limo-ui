import { expect, test, type Page } from "@playwright/test"
const integrated = process.env.OPENCODE_INTEGRATED === "1"
async function open(page: Page, locale = "en") {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  await page.goto(
    (integrated ? "/" : "/site/cases/opencode/preview.html") +
      "?lang=" +
      locale +
      (integrated ? "#/cases" : ""),
  )
  if (integrated) await page.getByRole("link", { name: "OpenCode", exact: true }).first().click()
  await expect(page.locator(".sb-case")).toBeVisible()
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })
const prompt = (page: Page) => page.getByRole("textbox", { name: /Prompt|提示词/ })
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const root = document.querySelector(".sb-case")!
        return [
          ...document.querySelectorAll<HTMLElement>(
            ".sb-title,.sb-grid,.sb-center,.sb-log,.sb-bottom,.sb-actions,.sb-nav,.sb-inspector,.sb-composer,.sb-panel,.sb-panel .limo-diff-wrapper",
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
test("fork a plan, approve one patch, interrupt the test and retry the failed fork", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  await button(page, "Fork the plan with Swift").click()
  await expect(prompt(page)).toHaveValue(/smaller patch/)
  await prompt(page).press("Enter")
  await button(page, "Approve").waitFor()
  await page.getByText("Review details").click()
  await expect(page.getByRole("region", { name: "Proposed edit" })).toContainText("[...rows]")
  await button(page, "Approve").click()
  await button(page, "Stop").click()
  await prompt(page).fill("keep the draft")
  await button(page, "Open parent").click()
  await expect(prompt(page)).toHaveValue("")
  await page.getByText("Fork 5", { exact: true }).click()
  await expect(prompt(page)).toHaveValue("keep the draft")
  await button(page, "Resume").click()
  await button(page, "Retry with Atlas").click()
  await button(page, "Approve").click()
  await expect(page.getByText(/Ties now resolve/)).toBeVisible()
  await expect(page.getByText("Pass", { exact: true })).toHaveCount(2)
  await expect(prompt(page)).toHaveValue("keep the draft")
  await button(page, "Undo turn").click()
  await expect(button(page, "Retry with Atlas")).toBeVisible()
  await button(page, "Redo turn").click()
  await expect(prompt(page)).toHaveValue("keep the draft")
  await fits(page)
})
test("command palette, keyboard tree, offline recovery and per-session permissions", async ({ page }) => {
  await open(page)
  const tree = page.getByRole("tree")
  await expect
    .poll(() =>
      tree.locator(".limo-tree-row[data-selected]").evaluate((e) => {
        const row = e.closest("[data-limo-row-selection]")
        return row && getComputedStyle(e).backgroundColor === "rgba(0, 0, 0, 0)"
      }),
    )
    .toBe(true)
  await tree.focus()
  await tree.press("ArrowDown")
  await tree.press("Enter")
  await expect(button(page, "Retry with Atlas")).toBeVisible()
  await page.keyboard.press("Control+k")
  await page.getByRole("combobox").fill("/new")
  await page.keyboard.press("Enter")
  await expect(page.getByText("Investigate a ranking bug")).toBeVisible()
  await page.getByText("Offline model trial", { exact: true }).click()
  await expect(button(page, "Send prompt")).toBeDisabled()
  await button(page, /Model · Nova/).click()
  await page.getByRole("combobox", { name: "Model" }).click()
  await page.getByRole("option", { name: "Atlas" }).click()
  await page.getByRole("checkbox", { name: "Edit" }).click()
  await page.keyboard.press("Escape")
  await expect(button(page, /Model · Atlas/)).toBeFocused()
  await prompt(page).press("Enter")
  await button(page, "Enable & continue").click()
  await button(page, "Reject").click()
  await expect(page.getByText(/Edit rejected/)).toBeVisible()
  await expect(page.getByText("No changes yet")).toBeVisible()
})
test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 740 } })
  test("approval follows the active session across language, theme, drawer and viewport changes", async ({
    page,
  }) => {
    await open(page)
    await fits(page)
    await button(page, "Fork after turn 1").tap()
    await button(page, "Apply the fix").tap()
    await button(page, "Send prompt").tap()
    await expect(button(page, "Approve")).toBeInViewport()
    await fits(page)
    await prompt(page).fill("用户草稿")
    await page.locator(".site-language select").selectOption("zh-CN")
    await expect(prompt(page)).toHaveValue("用户草稿")
    await expect(button(page, "批准")).toBeInViewport()
    if (integrated) await button(page, "切换至深色主题").tap()
    else await page.emulateMedia({ colorScheme: "dark" })
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
    await expect(prompt(page)).toHaveValue("用户草稿")
    await fits(page)
    await button(page, "会话").tap()
    await page.getByRole("dialog").getByText("排查重复分数", { exact: true }).tap()
    await expect(button(page, "继续")).toBeVisible()
    await expect(button(page, "批准")).toHaveCount(0)
    await button(page, "会话").tap()
    await page.getByRole("dialog").getByText("分叉 5", { exact: true }).tap()
    await expect(prompt(page)).toHaveValue("用户草稿")
    await button(page, "拒绝").tap()
    await expect(page.getByText(/已拒绝本次编辑/)).toBeVisible()
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 320 ? 740 : 844 })
      await fits(page)
    }
  })
  test("supports narrow reduced-motion drawers, long input, empty search and Escape", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "dark" })
    await open(page, "zh-CN")
    await button(page, "会话").tap()
    const search = page.getByRole("searchbox")
    await search.fill("x".repeat(80))
    await expect(page.getByRole("dialog").getByText("没有匹配的会话")).toBeVisible()
    await button(page, "清除搜索").tap()
    await page.keyboard.press("Escape")
    await expect(button(page, "会话")).toBeFocused()
    await prompt(page).fill("x".repeat(900))
    await prompt(page).press("Shift+Enter")
    await expect(prompt(page)).toHaveValue(/\n$/)
    await button(page, "发送提示词").tap()
    await button(page, "停止").tap()
    await fits(page)
    await button(page, "变更").tap()
    await expect(page.getByRole("dialog").getByRole("table", { name: /变更/ })).toBeVisible()
    await fits(page)
  })
})
test("keeps approval state during input method composition and preserves reading position", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 740 })
  await open(page)
  await button(page, "Fork after turn 1").click()
  await prompt(page).fill("整理同分商品")
  await prompt(page).dispatchEvent("keydown", { key: "Enter", isComposing: true })
  await expect(button(page, "Send prompt")).toBeEnabled()
  await prompt(page).press("Enter")
  await expect(button(page, "Approve")).toBeInViewport()
  await button(page, "Approve").click()
  const log = page.getByRole("region", { name: "Conversation" })
  await log.evaluate((node) => (node.scrollTop = 0))
  await expect(page.getByText(/Ties now resolve/)).toBeVisible()
  await expect.poll(() => log.evaluate((node) => node.scrollTop)).toBe(0)
  await fits(page)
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
        !target.matches(".sb-panel") ||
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
  const toggle = button(page, "Sessions")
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
