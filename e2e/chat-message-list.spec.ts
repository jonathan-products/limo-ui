import { expect, test, type Locator } from "@playwright/test"

async function offset(row: Locator) {
  return row.evaluate((el) => {
    const log = el.closest('[role="log"]')!
    return (
      el.getBoundingClientRect().top -
      log.getBoundingClientRect().top -
      parseFloat(getComputedStyle(log).paddingTop)
    )
  })
}

async function gap(log: Locator) {
  return log.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
}

test("preserves the reading line through prepends, incoming replies and reflow before returning to the tail", async ({
  page,
}) => {
  await page.goto("/?lang=en#/components/ChatMessageList")
  const log = page.getByRole("log", { name: "Kyoto field notes" })
  const brief = log.locator('[data-message-id="q-72"]')
  const jump = page.getByRole("button", { name: /Jump to latest/ })
  await expect(log).toHaveAttribute("data-windowed", "true")
  await expect.poll(() => gap(log)).toBeLessThanOrEqual(1)
  expect(await log.locator(".limo-message").count()).toBeLessThan(32)
  await expect(brief).toHaveCount(0)
  await page.getByRole("button", { name: "View brief" }).press("Enter")
  await expect(brief).toBeFocused()
  await expect.poll(async () => Math.abs(await offset(brief))).toBeLessThan(2)
  await expect(jump).toHaveAccessibleName("Jump to latest")
  await page.getByRole("button", { name: "Load earlier" }).click()
  await expect(page.getByText("222 messages")).toBeVisible()
  expect(Math.abs(await offset(brief))).toBeLessThan(2)
  await expect(jump).toHaveAccessibleName("Jump to latest")
  await page.getByRole("button", { name: "New reply", exact: true }).click()
  await expect(jump).toHaveAccessibleName("Jump to latest, New output")
  expect(Math.abs(await offset(brief))).toBeLessThan(2)
  await log
    .locator('[data-message-id="a-71"]')
    .evaluate((el) => el.append(document.createElement("hr"), "A late reply", document.createElement("hr")))
  await expect.poll(async () => Math.abs(await offset(brief))).toBeLessThan(2)
  // A very long reply growing above the current viewport must not move the reader.
  await log.locator('[data-message-id="a-71"]').evaluate((el) => {
    el.style.minHeight = "1200px"
  })
  await expect.poll(async () => Math.abs(await offset(brief))).toBeLessThan(2)
  await log.evaluate((el) => {
    el.scrollTop -= 20
  })
  await expect.poll(async () => Math.abs((await offset(brief)) - 20)).toBeLessThan(2)
  await expect(log.locator('[data-message-id="q-74"]')).toBeInViewport()
  await jump.press("Enter")
  await expect(log).toBeFocused()
  await expect.poll(() => gap(log)).toBeLessThanOrEqual(1)
  await expect(jump).toHaveCount(0)
  await expect(log.getByText(/ten-minute photo/)).toBeInViewport()
  await log.press("Home")
  await expect.poll(async () => log.evaluate((el) => el.scrollTop)).toBe(0)
  await expect(log.locator('[data-message-id="q-40"]')).toBeInViewport()
  await log.press("End")
  await expect.poll(() => gap(log)).toBeLessThanOrEqual(1)
})

test.describe("compact conversation", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test("keeps a Chinese reference visible and operable by touch in dark RTL", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=zh-CN#/components/ChatMessageList")
    const log = page.getByRole("log", { name: "京都漫步手记" })
    await expect(log).toBeVisible()
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    await log.evaluate((el) => el.closest(".limo-chat-viewport")!.setAttribute("dir", "rtl"))
    await page.getByRole("button", { name: "查看原文" }).tap()
    const brief = log.locator('[data-message-id="q-72"]')
    await expect(brief).toBeFocused()
    await page.getByRole("button", { name: "接收回复" }).tap()
    const jump = page.getByRole("button", { name: "跳至最新消息，有新内容" })
    await expect(jump).toBeVisible()
    // The return action needs its own space, even when the unseen label appears.
    const read = await log.boundingBox()
    const action = await jump.boundingBox()
    expect(action!.y).toBeGreaterThanOrEqual(read!.y + read!.height - 1)
    expect(await log.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    expect(await brief.evaluate((el) => getComputedStyle(el).animationName)).toBe("none")
    expect(Math.abs(await offset(brief))).toBeLessThan(2)
    await jump.tap()
    await expect(log).toBeFocused()
    await expect.poll(() => gap(log)).toBeLessThanOrEqual(1)
  })
})

test("a translated itinerary leaves the reader detached without announcing a reply", async ({ page }) => {
  await page.goto("/?lang=en#/components/ChatMessageList")
  await page.getByRole("button", { name: "View brief" }).click()
  await page.getByRole("button", { name: "Load earlier" }).click()
  await page.getByRole("combobox", { name: "Website language", exact: true }).selectOption("zh-CN")
  const jump = page.getByRole("button", { name: /跳至最新消息/ })
  await expect(jump).toHaveAccessibleName("跳至最新消息")
  await page.getByRole("button", { name: "接收回复" }).click()
  await expect(jump).toHaveAccessibleName("跳至最新消息，有新内容")
})
