import { expect, test, type Page } from "@playwright/test"

async function contacts(page: Page) {
  await page.goto("/?lang=en#/components/RepeatingFields")
  const add = page.getByRole("button", { name: "Add contact" })
  await add.click()
  const backup = page.getByRole("textbox", { name: "Contact 2" })
  await backup.fill("studio@example.test")
  const rows = page.locator("[data-limo-repeat-row]")
  return { add, backup, rows, grip: page.getByRole("button", { name: "Reorder contact 2" }) }
}

test("grip preview travels between rows, reverses on Escape, and commits the same edited field with focus", async ({
  page,
}) => {
  const { rows, grip, backup } = await contacts(page)
  await page.addStyleTag({ content: ".limo-reorder-list { --limo-duration: 1s }" })
  const stable = await rows.nth(1).getAttribute("data-limo-repeat-row")
  // The centered form can move while the new contact is still expanding.
  const [destination, original] = await rows.evaluateAll((items) => {
    const top = items[0].parentElement!.getBoundingClientRect().top
    return items.map((row) => row.getBoundingClientRect().top - top)
  })
  await grip.press("Enter")
  await page.keyboard.press("ArrowUp")
  const first = rows.first()
  await expect(first).toHaveAttribute("data-limo-repeat-row", stable!)
  await expect(first.locator(".limo-repeat-grip")).toBeFocused()
  const travel = await first.evaluate((el) => {
    const movement = el.getAnimations().find((a) => a instanceof Animation && !(a instanceof CSSTransition))
    if (!movement) throw new Error("Missing row travel")
    movement.pause()
    const list = el.parentElement!
    const sample = (progress: number) => {
      movement.currentTime = Number(movement.effect!.getTiming().duration) * progress
      return el.getBoundingClientRect().top - list.getBoundingClientRect().top
    }
    const start = sample(0)
    const end = sample(1)
    const midway = sample(0.2)
    const before = list.getBoundingClientRect().top
    el.scrollIntoView({ block: "center", behavior: "instant" })
    const after = list.getBoundingClientRect().top
    return { start, end, midway, before, after, scrolled: el.getBoundingClientRect().top - after }
  })
  expect(travel.start).toBeCloseTo(original, 1)
  expect(travel.end).toBeCloseTo(destination, 1)
  expect(travel.midway).toBeGreaterThan(destination)
  expect(travel.midway).toBeLessThan(original)
  expect(travel.after).not.toBe(travel.before)
  expect(travel.scrolled).toBeCloseTo(travel.midway, 1)
  await page.keyboard.press("Escape")
  await expect(grip).toBeFocused()
  await expect(backup).toHaveValue("studio@example.test")
  await page.keyboard.press("Space")
  await page.keyboard.press("Home")
  await page.keyboard.press("Enter")
  await expect(first.locator(".limo-repeat-grip")).toBeFocused()
  await expect(first.locator("input")).toHaveValue("studio@example.test")
  await expect(page.getByRole("status").filter({ hasText: "Moved to 1 of 2" })).toHaveCount(1)
})

test("mouse drag changes the committed order once and keeps the moved grip focused", async ({ page }) => {
  const { rows, grip } = await contacts(page)
  await expect(grip).toBeVisible()
  // Let the browser follow the grip as the newly added field settles.
  await grip.hover({ position: { x: 10, y: 10 } })
  const start = await grip.boundingBox()
  const target = await rows.first().boundingBox()
  await expect(grip).toHaveJSProperty("disabled", false)
  await page.mouse.down()
  await page.mouse.move(start!.x + 10, target!.y + target!.height / 2, { steps: 12 })
  await page.mouse.up()
  await expect(rows.first().locator("input")).toHaveValue("studio@example.test")
  await expect(rows.first().locator(".limo-repeat-grip")).toBeFocused()
  await expect(page.getByRole("button", { name: "Confirm order" })).toHaveCount(0)
})

test.describe("narrow contact form", () => {
  test.use({ viewport: { width: 320, height: 844 }, hasTouch: true })
  test("tap-only ordering works in reduced-motion Chinese dark RTL", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=zh-CN#/components/RepeatingFields")
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    const form = page.locator(".limo-fieldset")
    await page.locator(".detail-stage>.preview").evaluate((el) => (el.style.width = "224px"))
    await form.evaluate((el) => el.setAttribute("dir", "rtl"))
    await page.getByRole("button", { name: "添加联系人" }).tap()
    await page.getByRole("textbox", { name: "联系人 2" }).fill("mobile@example.test")
    await page.getByRole("button", { name: "调整联系人顺序 2" }).tap()
    await page.getByRole("button", { name: "上移", exact: true }).tap()
    expect(await form.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    expect(await form.locator("[data-moving]").evaluate((el) => el.getAnimations().length)).toBe(0)
    const layout = await form.locator("[data-moving]").evaluate((row) => {
      const input = row.querySelector("input")!
      const field = input.getBoundingClientRect()
      const buttons = Array.from(row.querySelectorAll("button"), (button) => button.getBoundingClientRect())
      return {
        addressFits: input.scrollWidth <= input.clientWidth + 1,
        separateTargets: buttons.every((button) => button.bottom <= field.top),
        occupiedWidth: field.width / row.getBoundingClientRect().width,
      }
    })
    expect(layout.addressFits).toBe(true)
    expect(layout.separateTargets).toBe(true)
    expect(layout.occupiedWidth).toBeGreaterThan(0.9)
    await page.getByRole("button", { name: "确认排序" }).tap()
    await expect(page.getByRole("textbox", { name: "联系人 1" })).toHaveValue("mobile@example.test")
    await expect(page.getByRole("button", { name: "调整联系人顺序 1" })).toBeFocused()
    await page.getByRole("button", { name: "移除联系人 2" }).tap()
    await expect(page.getByRole("button", { name: "添加联系人" })).toBeFocused()
  })
})

test("the toolbar returns focus to the same grip before the move button becomes disabled", async ({
  page,
}) => {
  const { grip, rows } = await contacts(page)
  await grip.press("Enter")
  await page.getByRole("button", { name: "Move up", exact: true }).press("Enter")
  await expect(rows.first().locator(".limo-repeat-grip")).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(grip).toBeFocused()
  await expect(rows.last().locator("input")).toHaveValue("studio@example.test")
})
