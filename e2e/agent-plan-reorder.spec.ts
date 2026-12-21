import { expect, test } from "@playwright/test"
import { checkCrossing, sampleMove, top as position } from "./reorder-motion"

test("keeps the focused AgentPlanEditor row on top while moving up", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/AgentPlanEditor")
  await page.addStyleTag({ content: ".limo-reorder-list { --limo-duration: 4s }" })
  await checkCrossing(page.getByRole("button", { name: "Move Write a summary up" }))
})

test("reorders immediately and retargets both visible plan steps during a reversal", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/#/components/AgentPlanEditor")
  const list = page.getByRole("region", { name: "Agent plan" }).locator("ol")
  const rows = list.locator(":scope > li")
  const outline = rows.filter({ has: page.getByText("Prepare an outline", { exact: true }) })
  const summary = rows.filter({ has: page.getByText("Write a summary", { exact: true }) })
  const moveDown = outline.getByRole("button", { name: "Move Prepare an outline down" })
  const moveUp = outline.getByRole("button", { name: "Move Prepare an outline up" })
  await expect(outline).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.addStyleTag({ content: ".limo-agent-plan-editor { --limo-duration: 4s }" })
  const start = { outline: await position(outline), summary: await position(summary) }

  await moveDown.press("Enter")
  await expect(rows.nth(1)).toContainText("Write a summary")
  await expect(rows.nth(2)).toContainText("Prepare an outline")
  await expect(moveDown).toBeFocused()
  await expect(moveDown).toHaveAttribute("aria-disabled", "true")
  const midway = { outline: await sampleMove(outline, 0.25), summary: await sampleMove(summary, 0.25) }
  expect(midway.outline).not.toBeNull()
  expect(midway.summary).not.toBeNull()
  for (const top of [midway.outline!, midway.summary!]) {
    expect(top).toBeGreaterThan(start.outline + 1)
    expect(top).toBeLessThan(start.summary - 1)
  }

  await moveUp.press("Enter")
  await expect(rows.nth(1)).toContainText("Prepare an outline")
  await expect(rows.nth(2)).toContainText("Write a summary")
  await expect(moveUp).toBeFocused()
  await expect(moveUp).toHaveAttribute("aria-disabled", "true")
  const reversal = { outline: await sampleMove(outline, 0), summary: await sampleMove(summary, 0) }
  expect(reversal.outline).not.toBeNull()
  expect(reversal.summary).not.toBeNull()
  expect(Math.abs(reversal.outline! - midway.outline!)).toBeLessThan(1)
  expect(Math.abs(reversal.summary! - midway.summary!)).toBeLessThan(1)

  await rows.evaluateAll((elements) =>
    elements.forEach((element) => element.getAnimations().forEach((motion) => motion.finish())),
  )
  const end = { outline: await position(outline), summary: await position(summary) }
  expect(end).toEqual(start)
  await expect(rows.first()).toContainText("Review the notes")
  await expect(moveUp).toBeFocused()

  await moveDown.press("Enter")
  await expect(rows.nth(2)).toContainText("Prepare an outline")
  expect(await sampleMove(outline, 0.25)).not.toBeNull()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect
    .poll(() => rows.evaluateAll((items) => items.flatMap((item) => item.getAnimations()).length))
    .toBe(0)
  const reduced = { outline: await position(outline), summary: await position(summary) }
  expect(reduced.outline).toBeGreaterThan(reduced.summary)
  await expect(moveDown).toBeFocused()
  await info.attach("reorder-positions", {
    body: JSON.stringify({ start, midway, reversal, end, reduced }),
    contentType: "application/json",
  })
})

test("reorders instantly with reduced motion and respects the locked step in narrow RTL", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 850 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/AgentPlanEditor")
  await page.locator("html").evaluate((element) => element.setAttribute("dir", "rtl"))
  const list = page.getByRole("region", { name: "Agent plan" }).locator("ol")
  const rows = list.locator(":scope > li")
  const blocked = list.getByRole("button", { name: "Move Prepare an outline up" })
  await expect(blocked).toHaveAttribute("aria-disabled", "true")
  await blocked.press("Enter")
  await expect(rows.nth(1)).toContainText("Prepare an outline")
  const move = list.getByRole("button", { name: "Move Write a summary up" })
  await move.press("Enter")
  await expect(rows.nth(1)).toContainText("Write a summary")
  await expect(move).toBeFocused()
  expect(
    await rows.evaluateAll((elements) => elements.flatMap((item) => item.getAnimations()).length),
  ).toBe(0)
  expect(await position(rows.nth(1))).toBeLessThan(await position(rows.nth(2)))
})

for (const change of ["add", "remove"] as const) {
  test(change + " during a paused plan reorder settles the surviving cards", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto("/#/components/AgentPlanEditor")
    const plan = page.getByRole("region", { name: "Agent plan" })
    const rows = plan.locator("ol > li")
    const outline = rows.filter({ hasText: "Prepare an outline" })
    const summary = rows.filter({ hasText: "Write a summary" })
    await expect(plan).toBeVisible()
    await page.addStyleTag({ content: ".limo-agent-plan-editor { --limo-duration: 4s }" })

    await outline.getByRole("button", { name: "Move Prepare an outline down" }).press("Enter")
    expect(await sampleMove(outline, 0.25)).not.toBeNull()
    expect(await sampleMove(summary, 0.25)).not.toBeNull()
    if (change === "add") {
      await plan.getByLabel("New step").fill("Check references")
      await plan.getByRole("button", { name: "Add step" }).press("Enter")
      await expect(rows.last()).toContainText("Check references")
    } else {
      await outline.getByRole("button", { name: "Remove Prepare an outline" }).press("Enter")
      await expect(outline).toHaveCount(0)
    }

    await expect(rows.nth(1)).toContainText("Write a summary")
    await expect(summary).toHaveCSS("translate", "none")
    expect(await rows.evaluateAll((items) => items.flatMap((item) => item.getAnimations()).length)).toBe(0)
  })
}
