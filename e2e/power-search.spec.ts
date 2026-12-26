import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("composes conditions, interrupts the moving highlight and recovers from empty results", async ({
  page,
  browserName,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/?lang=en#/components/PowerSearch")
  const input = page.getByRole("combobox", { name: "Filter work" })
  const list = page.getByRole("listbox", { name: "Filter suggestions" })
  const results = page.getByRole("list", { name: "Work queue" }).getByRole("listitem")
  await expect(results).toHaveCount(4)
  await input.click()
  await expect(list).toHaveAttribute("data-limo-row-selection", /move|resize/)
  await list.evaluate((el) => el.style.setProperty("--limo-fast", "6s"))
  await input.press("ArrowDown")
  await expect(list.getByRole("option", { name: "Status" })).toHaveAttribute("aria-selected", "true")
  const mid = await list.evaluate((el) => {
    const motion = el
      .getAnimations({ subtree: true })
      .find((a) => a instanceof CSSTransition && a.transitionProperty === "transform")
    if (!motion) throw Error("Missing selection movement")
    motion.pause()
    motion.currentTime = 900
    return {
      y: new DOMMatrix(getComputedStyle(el, "::before").transform).m42,
      target: (el.children[1] as HTMLElement).offsetTop,
    }
  })
  expect(mid.y).toBeGreaterThan(0)
  expect(mid.y).toBeLessThan(mid.target)
  await input.press("ArrowUp")
  await expect(list.getByRole("option", { name: "Owner" })).toHaveAttribute("aria-selected", "true")
  await list.evaluate((el) => {
    for (const a of el.getAnimations({ subtree: true })) a.finish()
  })
  expect(await list.evaluate((el) => new DOMMatrix(getComputedStyle(el, "::before").transform).m42)).toBe(0)
  await input.fill("sof")
  await input.press("Enter")
  await expect(results).toHaveCount(2)
  await expect(results.first()).toContainText("Sofia Chen")
  const edit = page.getByRole("button", { name: "Edit Owner is Sofia Chen" })
  await edit.click()
  await input.fill("unknown")
  await expect(page.getByText("No matches", { exact: true })).toBeVisible()
  await input.press("Escape")
  await expect(edit).toBeFocused()
  await expect(results).toHaveCount(2)
  await edit.press("Enter")
  // On macOS WebKit, Option+Tab includes buttons in native keyboard traversal.
  await input.press(browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab")
  await expect(page.getByRole("button", { name: "Cancel filter" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(edit).toBeFocused()
  await input.fill("done")
  await input.press("Enter")
  await expect(page.getByText("No work matches all filters")).toBeVisible()
  await page.getByRole("button", { name: "Show all work" }).click()
  await expect(results).toHaveCount(5)
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute("aria-expanded", "false")
})

test.describe("touch input", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 820 },
  })
  test("completes a Chinese RTL rule and removes it without overflowing a narrow host", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/?lang=zh-CN#/components/PowerSearch")
    const input = page.getByRole("combobox", { name: "筛选工作项" })
    const search = page.locator(".limo-power-search")
    await page.locator(".detail-stage>.preview").evaluate((el) => {
      el.style.width = "224px"
      el.setAttribute("dir", "rtl")
    })
    await page.getByRole("button", { name: "切换至深色主题" }).tap()
    await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
    await input.tap()
    const list = search.getByRole("listbox")
    const tapOption = async (name: string) => {
      const option = list.getByRole("option", { name, exact: true })
      expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44)
      await option.tap()
    }
    await tapOption("负责人")
    await tapOption("是")
    await input.press("ArrowDown")
    expect(await list.evaluate((el) => getComputedStyle(el, "::before").transitionDuration)).toBe("0s")
    const { violations } = await new AxeBuilder({ page })
      .include(".limo-power-search")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze()
    expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])
    await tapOption("Sofia Chen")
    const results = page.getByRole("list", { name: "工作队列" }).getByRole("listitem")
    await expect(results).toHaveCount(2)
    const remove = page.getByRole("button", { name: "移除 负责人 是 Sofia Chen" })
    expect((await remove.boundingBox())!.width).toBeGreaterThanOrEqual(44)
    await remove.tap()
    await expect(results).toHaveCount(4)
    await input.fill("LongUnbrokenTitle".repeat(6))
    await input.press("Enter")
    await expect(page.getByText("没有符合全部条件的工作项")).toBeVisible()
    expect(await search.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1)
    await page.emulateMedia({ forcedColors: "active" })
    await input.tap()
    await expect(list.getByRole("option").first()).toHaveCSS("outline-style", "solid")
    await input.press("Escape")
  })
})
