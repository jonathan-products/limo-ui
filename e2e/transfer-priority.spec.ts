import { expect, test } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"

test("moves visible recipients across hidden slots and reverses from a moving frame", async ({ page }) => {
  await page.goto("/#/components/TransferList")
  await page.getByRole("button", { name: "Recipients" }).click()
  const list = page.getByRole("group", { name: "Recipients" })
  const left = list.getByRole("group", { name: "Available" })
  const right = list.getByRole("group", { name: "Included" })
  await left.getByRole("searchbox").fill("Web")
  await right.getByRole("searchbox").fill("Web")
  const typography = await list.locator(".limo-transfer-option").evaluateAll((rows) =>
    rows.map((row) => {
      const css = getComputedStyle(row)
      return [css.fontSize, css.lineHeight, css.color].join(" ")
    }),
  )
  expect(new Set(typography).size).toBe(1)
  const order = () =>
    right.getByRole("checkbox").evaluateAll((nodes) => nodes.map((n) => (n as HTMLInputElement).value))
  const theo = right.getByRole("checkbox", { name: "Theo · Web" })
  await theo.check()
  // Filtering resizes both columns and recenters the demo. Establish the viewport
  // baseline before slowing down only the reorder and interrupting it mid-flight.
  const panels = list.locator(".limo-transfer-options")
  await expect(panels).toHaveCount(2)
  await expect
    .poll(() =>
      panels.evaluateAll((nodes) =>
        nodes.every((node) => {
          const shell = node.parentElement!
          return (
            Math.abs(shell.clientHeight - node.clientHeight) <= 1 &&
            !shell.getAnimations().some((a) => a instanceof CSSTransition && a.transitionProperty === "height")
          )
        }),
      ),
    )
    .toBe(true)
  const rowOffset = () =>
    theo.evaluate((input) => input.getBoundingClientRect().top - input.closest("ol")!.getBoundingClientRect().top)
  const slot = await rowOffset()
  await list.evaluate((el) => el.style.setProperty("--limo-duration", "2s"))
  const initial = (await theo.boundingBox())!.y
  await theo.press("Alt+ArrowUp")
  await expect(theo).toBeFocused()
  expect(await order()).toEqual(["Theo", "Mia", "Ava"])
  await expect.poll(async () => (await theo.boundingBox())!.y).toBeLessThan(initial - 1)
  expect(await rowOffset()).toBeLessThan(slot - 1)
  expect(
    await right.locator("li").evaluateAll((rows) => rows.some((row) => row.getAnimations().length > 0)),
  ).toBe(true)
  await page.keyboard.press("Alt+ArrowDown")
  expect(await order()).toEqual(["Mia", "Theo", "Ava"])
  await expect(theo).toBeChecked()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect.poll(async () => (await theo.boundingBox())!.y).toBeCloseTo(initial, 0)
  expect(await rowOffset()).toBeCloseTo(slot, 0)
  await right.getByRole("button", { name: "Move Theo · Web up" }).click()
  await right.getByRole("searchbox").clear()
  expect(await order()).toEqual(["Theo", "Sofia", "Mia", "Ravi", "Ava"])
  await expect(left.getByRole("searchbox")).toHaveValue("Web")
  await expect(list.getByRole("status")).toContainText("Theo · Web, position 1 of 5")
})

test.describe("mobile priority", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 810 } })
  test("offers touch targets in dark RTL without stale motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=zh-CN#/components/TransferList")
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    await page.getByRole("button", { name: "接收人" }).tap()
    const panel = page.getByRole("group", { name: "已选", exact: true })
    await panel.evaluate((el) => el.setAttribute("dir", "rtl"))
    const up = panel.getByRole("button", { name: "上移Sofia · 数据" })
    expect((await up.boundingBox())!.width).toBeGreaterThanOrEqual(44)
    await up.tap()
    await expect(up).toHaveAttribute("aria-disabled", "true")
    expect(
      await panel.locator("li").evaluateAll((rows) => rows.some((row) => row.getAnimations().length > 0)),
    ).toBe(false)
    await expect(panel.getByRole("checkbox").first()).toHaveValue("Sofia")
    const recipient = panel.getByRole("checkbox").first()
    await recipient.focus()
    for (let step = 0; step < 4; step++) await page.keyboard.press("Alt+ArrowDown")
    const last = panel.getByRole("checkbox").last()
    await expect(last).toBeFocused()
    const scroll = (await panel.locator(".limo-transfer-scroll").boundingBox())!
    await expect.poll(async () => (await last.boundingBox())!.y).toBeLessThan(scroll.y + scroll.height)
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-transfer-list")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
    expect(violations.map((v) => v.id)).toEqual([])
  })
})
