import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"

const route = "/#/components/PermissionRequest"

async function durationLayout(group: Locator) {
  return group.evaluate((el) => {
    const card = el.closest(".limo-permission-request")!
    const labels = [...el.querySelectorAll<HTMLElement>(".limo-segmented-label > span")]
    const wrappedWords = labels.flatMap((label) => {
      const text = label.firstChild
      if (!text || text.nodeType !== Node.TEXT_NODE) {
        return label.getClientRects().length > 1 ? [label.textContent ?? ""] : []
      }
      return Array.from(text.textContent!.matchAll(/\S+/g), (word) => {
        const range = document.createRange()
        range.setStart(text, word.index!)
        range.setEnd(text, word.index! + word[0].length)
        return range.getClientRects().length > 1 ? word[0] : ""
      }).filter(Boolean)
    })
    const lineCounts = labels.map((label) => {
      const range = document.createRange()
      range.selectNodeContents(label)
      return range.getClientRects().length
    })
    const cardBox = card.getBoundingClientRect()
    const groupBox = el.getBoundingClientRect()
    const styles = getComputedStyle(card)
    const contentStart = cardBox.left + parseFloat(styles.paddingLeft) + parseFloat(styles.borderLeftWidth)
    const contentEnd = cardBox.right - parseFloat(styles.paddingRight) - parseFloat(styles.borderRightWidth)
    const segmentWidths = [...el.querySelectorAll<HTMLElement>(":scope > .limo-check-label")].map(
      (segment) => Math.round(segment.getBoundingClientRect().width),
    )
    return {
      wrappedWords,
      lineCounts,
      unusedStart: Math.round(groupBox.left - contentStart),
      unusedEnd: Math.round(contentEnd - groupBox.right),
      overflow: card.scrollWidth - card.clientWidth,
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      segmentWidths,
    }
  })
}

test("grants a scoped permission with the keyboard and keeps the card usable at phone width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(route)

  const card = page.getByRole("region", { name: "Push commits to main" })
  await expect(card.getByText("Coder")).toBeVisible()
  await expect(card.getByText("High risk")).toBeVisible()

  const more = card.locator(".limo-permission-more")
  await expect(more).toHaveAccessibleName("+2 more")
  await more.focus()
  await page.keyboard.press("Enter")
  await expect(more).toHaveAttribute("aria-expanded", "true")
  await expect(more).toHaveAccessibleName("Show less")

  const once = card.getByRole("radio", { name: "Once" })
  await once.focus()
  await page.keyboard.press("ArrowRight")
  await expect(card.getByRole("radio", { name: "For 1 hour" })).toBeChecked()
  await page.keyboard.press("Tab")
  await expect(card.getByRole("button", { name: "Deny" })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(card.getByRole("button", { name: "Allow for 1 hour" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(card.getByRole("status")).toContainText("Allowed")
  await expect(card.getByRole("status")).toContainText("For 1 hour")
  await expect(card.getByRole("heading", { name: "Push commits to main" })).toBeFocused()
  await expect(card.locator(".limo-adaptive")).toHaveCSS("transition-duration", "0s")
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  for (const theme of ["light", "dark"] as const) {
    if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", theme)
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-permission-request")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
  }
})

async function assertDurationFillsCard(page: Page, expectSingleLine: boolean) {
  const card = page.getByRole("region", { name: "Push commits to main" })
  const group = card.getByRole("radiogroup", { name: "Grant duration" })
  await expect(group.getByRole("radio", { name: "For 1 hour" })).toBeVisible()
  const layout = await durationLayout(group)
  if (expectSingleLine) {
    expect(layout.wrappedWords).toEqual([])
    expect(layout.lineCounts.every((lines) => lines === 1)).toBe(true)
    expect(Math.max(...layout.segmentWidths) - Math.min(...layout.segmentWidths)).toBeLessThanOrEqual(2)
  }
  expect(layout.unusedStart).toBeLessThanOrEqual(1)
  expect(layout.unusedEnd).toBeLessThanOrEqual(1)
  expect(layout.overflow).toBeLessThanOrEqual(0)
  expect(layout.pageOverflow).toBeLessThanOrEqual(0)
}

test("keeps duration labels on one line and fills the card at 382px and 390px", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  const preview = page.locator(".detail-stage > .preview")

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(route)
  await expect(preview).toHaveCSS("width", "382px")
  await assertDurationFillsCard(page, true)

  await preview.evaluate((el) => {
    ;(el as HTMLElement).style.setProperty("--demo-width", "390px")
  })
  await expect(preview).toHaveCSS("width", "390px")
  await assertDurationFillsCard(page, true)

  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto(route)
  await assertDurationFillsCard(page, true)

  await preview.evaluate((el) => {
    ;(el as HTMLElement).style.setProperty("--demo-width", "224px")
  })
  await expect(preview).toHaveCSS("width", "224px")
  await assertDurationFillsCard(page, false)
})

test("hides Always for a destructive refund and retries a failed grant", async ({ page }) => {
  await page.goto(route)
  const billing = page.getByRole("region", { name: "Issue a customer refund" })
  await expect(billing.getByRole("radio", { name: "Always" })).toHaveCount(0)
  await expect(billing.getByText("Destructive")).toBeVisible()
  await billing.getByRole("button", { name: "Allow once" }).click()
  await expect(billing.getByRole("alert")).toBeVisible()
  await expect(billing.getByRole("radio", { name: "Once" })).toBeChecked()
  await billing.getByRole("button", { name: "Retry" }).click()
  await expect(billing.getByRole("status")).toContainText("Allowed")
})

test("localizes the mock permission workflow and keeps recovery reachable on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=zh-CN#/components/PermissionRequest")
  const coding = page.getByRole("region", { name: "向 main 推送提交" })
  const refund = page.getByRole("region", { name: "向客户退款" })
  await expect(coding.getByRole("radiogroup", { name: "授权时长" })).toBeVisible()
  await coding.getByRole("button", { name: "另有 2 项" }).click()
  await expect(coding.getByText("通知发布频道")).toBeVisible()
  await expect(refund.getByRole("radio", { name: "始终允许" })).toHaveCount(0)
  expect(
    (await refund.getByRole("button", { name: "允许 · 仅本次" }).boundingBox())!.height,
  ).toBeGreaterThanOrEqual(32)
  await refund.getByRole("button", { name: "允许 · 仅本次" }).press("Enter")
  await expect(refund.getByRole("alert")).toHaveText("账单服务暂不可用。")
  await expect(refund.getByRole("alert")).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(refund.getByRole("button", { name: "重试" })).toBeFocused()
  expect((await refund.getByRole("button", { name: "重试" }).boundingBox())!.height).toBeGreaterThanOrEqual(
    32,
  )
  await page.keyboard.press("Enter")
  await expect(refund.getByRole("status")).toHaveText("已允许 · 仅本次")
  await refund.getByRole("button", { name: "撤销" }).click()
  await expect(refund.getByRole("status")).toHaveText("已撤销")
})
