import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator } from "@playwright/test"

const route = "/?lang=en#/components/SelectableCardGroup"

function marker(list: Locator) {
  return list.evaluate((element) => {
    const style = getComputedStyle(element, "::before")
    const selected = element.querySelector<HTMLElement>("label:has(:checked)")!
    return {
      end: selected.offsetTop,
      y: new DOMMatrixReadOnly(style.transform).m42,
      height: parseFloat(style.height),
      targetHeight: selected.offsetHeight,
    }
  })
}

test("one radio outline follows interrupted changes while focus and checks update immediately", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto(route)
  const group = page.getByRole("radiogroup", { name: "Delivery schedule" })
  const list = group.locator(".limo-selectable-cards-list")
  const instant = group.getByRole("radio", { name: "Instant" })
  const daily = group.getByRole("radio", { name: "Daily digest" })
  await expect(daily).toBeChecked()
  await page.evaluate(() => document.fonts.ready)
  expect(
    await list.evaluate((node) => getComputedStyle(node, "::before").transitionDuration.split(",")[0]),
  ).toBe("0.13s")
  await list.evaluate((node) => node.style.setProperty("--limo-fast", "5s"))
  const start = await marker(list)
  expect(start.y).toBe(start.end)
  await daily.press("ArrowDown")
  await expect(instant).toBeFocused()
  await expect(instant).toBeChecked()
  await expect(instant.locator("..")).toHaveCSS("outline-style", "solid")

  // Seek the real transition to avoid racing the browser on slow CI workers.
  await list.evaluate((node) => {
    const slide = node
      .getAnimations({ subtree: true })
      .find(
        (animation) => animation instanceof CSSTransition && animation.transitionProperty === "transform",
      )
    if (!slide) throw new Error("Missing selection transition")
    slide.pause()
    slide.currentTime = 750
  })
  const middle = await marker(list)
  expect(middle.y).toBeGreaterThan(middle.end)
  expect(middle.y).toBeLessThan(start.y)
  await page.keyboard.press("ArrowUp")
  await expect(daily).toBeChecked()
  await expect(daily).toBeFocused()
  const reversed = await marker(list)
  expect(reversed.y).toBeGreaterThanOrEqual(middle.y - 1)
  expect(reversed.y).toBeLessThan(start.y)
  await list.evaluate((node) =>
    node.getAnimations({ subtree: true }).forEach((animation) => animation.finish()),
  )
  const settled = await marker(list)
  expect(settled.y).toBe(start.end)
  expect(settled.height).toBe(settled.targetHeight)

  await page.keyboard.press("Tab")
  const inbox = page.getByRole("checkbox", { name: "Inbox" })
  await expect(inbox).toBeFocused()
  await page.keyboard.press("Space")
  await expect(inbox).not.toBeChecked()
  await expect(daily).toBeChecked()
})

test.describe("compact cards", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 800 },
    colorScheme: "light",
  })

  test("keeps whole-card touch, locale changes and long RTL details within their groups", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto(route)
    const schedule = page.getByRole("radiogroup", { name: "Delivery schedule" })
    await schedule.getByText("As soon as updates arrive").tap()
    await expect(schedule.getByRole("radio", { name: "Instant" })).toBeChecked()
    const unavailable = schedule.getByText("Unavailable on this plan")
    await unavailable.scrollIntoViewIfNeeded()
    const bounds = (await unavailable.boundingBox())!
    await page.touchscreen.tap(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
    await expect(schedule.getByRole("radio", { name: "Instant" })).toBeChecked()
    await expect(schedule.getByRole("radio", { name: "Weekly digest" })).toBeDisabled()
    await page.getByText("Email", { exact: true }).tap()
    await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(2)

    await page.getByRole("combobox", { name: "Website language" }).selectOption("zh-CN")
    const group = page.getByRole("radiogroup", { name: "推送频率" })
    await expect(group.getByRole("radio", { name: "即时推送" })).toBeChecked()
    await expect(page.getByRole("checkbox", { name: "电子邮件" })).toBeChecked()
    await group.evaluate((element) => {
      element.setAttribute("dir", "rtl")
      element.style.inlineSize = "224px"
      element.querySelector(".limo-selectable-card-copy span")!.textContent = "长标签" + "a".repeat(60)
    })

    for (const theme of ["light", "dark"]) {
      if (theme === "dark") await page.getByRole("button", { name: "切换至深色主题" }).tap()
      await expect(page.locator("html")).toHaveAttribute("data-limo-theme", theme)
      expect(await group.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(224)
      const { violations } = await new AxeBuilder({ page })
        .include(".limo-selectable-cards")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
      expect(violations.map(({ id, nodes }) => [id, nodes.map(({ target }) => target)])).toEqual([])
    }
    const daily = group.getByRole("radio", { name: "每日摘要" })
    await daily.tap()
    await expect(daily).toBeChecked()
    const list = group.locator(".limo-selectable-cards-list")
    const moved = await marker(list)
    expect(moved.y).toBe(moved.end)
    expect(await list.evaluate((node) => node.getAnimations({ subtree: true }).length)).toBe(0)

    await page.emulateMedia({ forcedColors: "active", colorScheme: "dark", reducedMotion: "reduce" })
    await daily.press("ArrowUp")
    const instant = group.getByRole("radio").first()
    await expect(instant).toBeFocused()
    await expect(instant).toBeChecked()
    await expect(instant.locator("..")).toHaveCSS("outline-style", "solid")
    expect(await list.evaluate((node) => getComputedStyle(node, "::before").display)).toBe("none")
    for (const card of await list.locator("label").all()) {
      const ink = await card.evaluate((node) => getComputedStyle(node).color)
      await expect(card.locator("svg")).toHaveCSS("color", ink)
      await expect(card.locator(".limo-selectable-card-copy > span").last()).toHaveCSS("color", ink)
    }
  })
})
