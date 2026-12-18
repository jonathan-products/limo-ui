import { expect, test, type Page } from "@playwright/test"

test.use({ viewport: { width: 320, height: 720 }, hasTouch: true, isMobile: true })

async function gesture(page: Page, start: { x: number; y: number }, end: { x: number; y: number }) {
  const cdp = await page.context().newCDPSession(page)
  try {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [start] })
    for (const fraction of [0.25, 0.5, 0.75, 1]) {
      const x = start.x + fraction * (end.x - start.x)
      const y = start.y + fraction * (end.y - start.y)
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] })
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  } finally {
    await cdp.detach()
  }
}

test("refreshes by touch and through the visible refresh control", async ({ page }) => {
  await page.goto("/#/components/PullToRefresh")
  const area = page.getByRole("region", { name: "Workspace updates" })
  await expect(area).toContainText("Ready for review")
  await area.scrollIntoViewIfNeeded()
  const box = await area.boundingBox()
  if (!box) throw new Error("Missing refresh region geometry")
  const x = box.x + Math.round(box.width / 2)
  await gesture(page, { x, y: box.y + 12 }, { x, y: box.y + 100 })
  await expect(area).toContainText("New comments")
  await page.getByRole("button", { name: "Refresh" }).tap()
  await expect(area).toContainText("Draft updated")
})

test("opens a row action by touch and through the visible actions control", async ({ page }) => {
  await page.goto("/#/components/SwipeActions")
  const row = page.getByRole("group", { name: "Design notes" })
  await row.scrollIntoViewIfNeeded()
  const box = await row.boundingBox()
  if (!box) throw new Error("Missing swipe row geometry")
  const y = box.y + Math.round(box.height / 2)
  await gesture(page, { x: box.x + 115, y }, { x: box.x + 24, y })
  await expect(row.getByRole("button", { name: "Actions" })).toHaveAttribute("aria-expanded", "true")
  await row.getByRole("button", { name: "Pin", exact: true }).tap()
  await expect(row).toContainText("Pinned")
  await row.getByRole("button", { name: "Actions" }).tap()
  await expect(row.getByRole("button", { name: "Unpin" })).toBeVisible()
})
