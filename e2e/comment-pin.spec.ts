import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator } from "@playwright/test"

async function geometry(frame: Locator) {
  return frame.evaluate((node) => {
    const bounds = node.getBoundingClientRect()
    return Array.from(node.querySelectorAll("button"), (button) => {
      const rect = button.getBoundingClientRect()
      return {
        x: ((button.hasAttribute("data-right") ? rect.right : rect.left) - bounds.x) / bounds.width,
        y: ((button.hasAttribute("data-above") ? rect.bottom : rect.top) - bounds.y) / bounds.height,
        inside:
          rect.x >= bounds.x - 1 &&
          rect.right <= bounds.right + 1 &&
          rect.y >= bounds.y - 1 &&
          rect.bottom <= bounds.bottom + 1,
        target: Math.min(rect.width, rect.height),
      }
    })
  })
}

test("moves between overlapping discussions, restores their drafts and returns to the right pin", async ({
  page,
}) => {
  await page.goto("/?lang=en#/components/CommentPin")
  const review = page.getByRole("region", { name: "Cover photo review" })
  const group = review.getByRole("button", { name: /2 comments.*James Wilson.*Mia Reed/ })
  const close = review.getByRole("button", { name: "Close comment" })
  const reply = review.getByRole("textbox", { name: "Reply" })
  await expect(review.getByRole("img")).toBeVisible()
  await group.press("Enter")
  await expect(close).toBeFocused()
  await expect(review.getByText(/brighten the boathouse/)).toBeVisible()
  await reply.fill("Try the warm version")
  await review.getByRole("button", { name: "Next comment" }).press("Enter")
  await expect(reply).toHaveValue("")
  await reply.fill("Retain this crop")
  await reply.press("Escape")
  await expect(group).toBeFocused()
  await expect(reply).toHaveCount(0)
  await group.press("Enter")
  await expect(reply).toHaveValue("Try the warm version")
  await reply.press("Enter")
  await expect(review.getByText("Try the warm version")).toBeVisible()
  await expect(reply).toBeFocused()
  await expect(reply).toHaveValue("")
  await review.getByRole("button", { name: "Next comment" }).click()
  await expect(reply).toHaveValue("Retain this crop")
  await review.getByRole("button", { name: "Resolve comment" }).click()
  await expect(review.getByText("Resolved", { exact: true })).toBeVisible()
  await expect(reply).toHaveCount(0)
  await review.getByRole("button", { name: "Reopen comment" }).click()
  await expect(reply).toHaveValue("Retain this crop")
  await close.click()
  await expect(group).toBeFocused()
  await expect(review.getByRole("button", { name: /1 comment.*Sofia/ })).toHaveAttribute(
    "aria-expanded",
    "false",
  )
})

test.describe("touch comments", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    colorScheme: "light",
    contextOptions: { reducedMotion: "reduce" },
  })
  test("physical pin coordinates survive resizing, translation, RTL and dark mode", async ({ page }) => {
    await page.goto("/?lang=en#/components/CommentPin")
    const review = page.locator(".limo-comment-pin")
    const frame = review.locator(".limo-pin-frame")
    await expect(frame.getByRole("button")).toHaveCount(2)
    await frame.getByRole("button").last().tap()
    await review.getByRole("textbox").fill("A note")
    await page.locator(".site-language select").first().selectOption("zh-CN")
    await expect(review.getByRole("textbox", { name: "回复" })).toHaveValue("A note")
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    await review.evaluate((el) => el.setAttribute("dir", "rtl"))
    for (const width of [318, 224, 288]) {
      await page.locator(".detail-stage>.preview").evaluate((el, w) => (el.style.width = w + "px"), width)
      await expect
        .poll(async () =>
          (await geometry(frame)).map(({ x, y, inside, target }) => [
            Math.round(x * 100),
            Math.round(y * 100),
            inside,
            target >= 44,
          ]),
        )
        .toEqual([
          [23, 39, true, true],
          [76, 75, true, true],
        ])
      expect(await review.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
    }
    await review.getByRole("button", { name: "下一条批注" }).tap()
    await expect(review.getByText(/倒影/)).toBeVisible()
    await review.getByRole("button", { name: "上一条批注" }).tap()
    await expect(review.getByRole("textbox")).toHaveValue("A note")
    const audit = await new AxeBuilder({ page })
      .include(".limo-comment-pin")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
    await review.getByRole("button", { name: "关闭批注" }).tap()
    await expect(frame.getByRole("button").last()).toBeFocused()
    expect(await review.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0)
  })
})
