import { expect, test, type Locator } from "@playwright/test"
import { checkCrossing, sampleMove, top } from "./reorder-motion"

test("keeps the focused SortableList row on top while moving up", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/SortableList")
  await page.addStyleTag({ content: ".limo-reorder-list { --limo-duration: 4s }" })
  await checkCrossing(page.getByRole("button", { name: "Move Review the draft up" }))
})

async function finishMoves(rows: Locator) {
  await rows.evaluateAll((elements) => {
    for (const element of elements) for (const movement of element.getAnimations()) movement.finish()
  })
  const stopped = await rows.evaluateAll((elements) =>
    elements.every((element) => {
      const style = (element as HTMLElement).style
      return getComputedStyle(element).translate === "none" && !style.translate && !style.transform
    }),
  )
  expect(stopped).toBe(true)
}

test("keeps keyboard focus and retargets the visible row positions when reversing", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 850 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/SortableList")
  const list = page.getByRole("list", { name: "Meeting agenda" })
  const rows = list.getByRole("listitem")
  const welcome = rows.filter({ hasText: "Welcome the team" })
  const review = rows.filter({ hasText: "Review the draft" })
  const up = list.getByRole("button", { name: "Move Review the draft up" })
  const down = list.getByRole("button", { name: "Move Review the draft down" })
  await expect(list).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.addStyleTag({ content: ".limo-sortable-list { --limo-duration: 4s }" })
  const start = { welcome: await top(welcome), review: await top(review) }

  await up.press("Enter")
  await expect(rows.first()).toContainText("Review the draft")
  await expect(up).toBeFocused()
  await expect(up).toHaveAttribute("aria-disabled", "true")
  const midway = { welcome: await sampleMove(welcome, 0.25), review: await sampleMove(review, 0.25) }
  for (const y of [midway.welcome, midway.review]) {
    expect(y).not.toBeNull()
    expect(y!).toBeGreaterThan(start.welcome + 1)
    expect(y!).toBeLessThan(start.review - 1)
  }

  await down.press("Enter")
  await expect(rows.nth(1)).toContainText("Review the draft")
  await expect(down).toBeFocused()
  const reversal = { welcome: await sampleMove(welcome, 0), review: await sampleMove(review, 0) }
  expect(reversal).toEqual(midway)
  await finishMoves(rows)
  const end = { welcome: await top(welcome), review: await top(review) }
  expect(end).toEqual(start)
  await info.attach("keyboard-row-positions", {
    body: JSON.stringify({ start, midway, reversal, end }),
    contentType: "application/json",
  })
})

test("native dragging highlights the target and animates every displaced row on drop", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 850 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/SortableList")
  const list = page.getByRole("list", { name: "Meeting agenda" })
  const rows = list.getByRole("listitem")
  const welcome = rows.filter({ hasText: "Welcome the team" })
  const review = rows.filter({ hasText: "Review the draft" })
  const publish = rows.filter({ hasText: "Publish the notes" })
  await expect(publish).toBeVisible()
  await publish.scrollIntoViewIfNeeded()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.addStyleTag({ content: ".limo-sortable-list { --limo-duration: 4s }" })
  const cards = [welcome, review, publish]
  const start = await Promise.all(cards.map(top))
  const source = (await publish.boundingBox())!
  const target = (await welcome.boundingBox())!
  await page.mouse.move(source.x + 8, source.y + source.height / 2)
  await page.mouse.down()
  await page.mouse.move(target.x + 8, target.y + target.height / 2, { steps: 12 })
  // A second mouse move delivers dragover reliably after the native drag begins.
  await page.mouse.move(target.x + 9, target.y + target.height / 2)
  await expect(welcome).toHaveAttribute("data-drop-target", "")
  await page.mouse.up()

  await expect(rows.first()).toContainText("Publish the notes")
  await expect(rows.nth(1)).toContainText("Welcome the team")
  await expect(rows.nth(2)).toContainText("Review the draft")
  await expect(list.locator("[data-drop-target]")).toHaveCount(0)
  const midway = await Promise.all(cards.map((row) => sampleMove(row, 0.25)))
  await finishMoves(rows)
  const end = await Promise.all(cards.map(top))
  for (const [index, y] of midway.entries()) {
    expect(y).not.toBeNull()
    expect(y!).toBeGreaterThan(Math.min(start[index], end[index]) + 1)
    expect(y!).toBeLessThan(Math.max(start[index], end[index]) - 1)
  }
  await info.attach("drag-row-positions", {
    body: JSON.stringify({ start, midway, end }),
    contentType: "application/json",
  })
})

test("updates immediately at narrow RTL widths with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/SortableList")
  await page.locator("html").evaluate((element) => element.setAttribute("dir", "rtl"))
  const list = page.getByRole("list", { name: "Meeting agenda" })
  const rows = list.getByRole("listitem")
  const blocked = list.getByRole("button", { name: "Move Welcome the team up" })
  await expect(blocked).toHaveAttribute("aria-disabled", "true")
  await blocked.press("Enter")
  await expect(rows.first()).toContainText("Welcome the team")
  const move = list.getByRole("button", { name: "Move Review the draft up" })
  await move.press("Enter")
  await expect(rows.first()).toContainText("Review the draft")
  await expect(move).toBeFocused()
  await expect(move).toHaveAttribute("aria-disabled", "true")
  expect(await rows.evaluateAll((elements) => elements.flatMap((row) => row.getAnimations()).length)).toBe(
    0,
  )
  expect(await top(rows.first())).toBeLessThan(await top(rows.nth(1)))
})

test("continues to animate with host-defined lists of CSS animation timings", async ({ page }) => {
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/SortableList")
  const list = page.getByRole("list", { name: "Meeting agenda" })
  const rows = list.getByRole("listitem")
  const review = rows.filter({ hasText: "Review the draft" })
  const move = review.getByRole("button", { name: "Move Review the draft up" })
  await page.addStyleTag({
    content: ".limo-sortable-list { --limo-duration: 4s; animation-timing-function: ease-in, linear }",
  })
  await expect(list).toHaveCSS("animation-timing-function", "ease-in, linear")
  await move.press("Enter")
  expect(errors).toEqual([])
  await expect(rows.first()).toContainText("Review the draft")
  await expect(move).toBeFocused()
  expect(await sampleMove(review, 0.25)).not.toBeNull()
  await finishMoves(rows)
})
