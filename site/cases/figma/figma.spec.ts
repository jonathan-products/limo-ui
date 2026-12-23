import { expect, test, type Page } from "@playwright/test"
const integrated = process.env.FIGMA_INTEGRATED === "1"
async function open(page: Page, locale = "en") {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  await page.goto(
    (integrated ? "/" : "/site/cases/figma/preview.html") +
      "?lang=" +
      locale +
      (integrated ? "#/cases" : ""),
  )
  if (integrated) await page.getByRole("link", { name: "Figma", exact: true }).first().click()
  await expect(page.locator(".fg-case")).toBeVisible()
}
const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name, exact: true })
async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const root = document.querySelector(".fg-case")!
        return [
          ...document.querySelectorAll<HTMLElement>(
            ".fg-layout,.fg-tools,.fg-nav,.fg-inspector,.fg-drawer,.fg-threads,.fg-fields,.fg-changed,.fg-compose,.fg-layers,.fg-property,.limo-diff-wrapper,.fg-content,.fg-case>footer,.fg-case>header",
          ),
        ]
          .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.className)
          .concat(
            root.getBoundingClientRect().bottom > innerHeight + 1 ||
              document.body.scrollWidth > innerWidth ||
              document.body.scrollHeight > innerHeight + 1 ||
              document.documentElement.scrollHeight > innerHeight + 1
              ? "page"
              : ([] as string[]),
          )
      }),
    )
    .toEqual([])
}

test("pairs layer selection, old and new styles, validation and approval", async ({ page }) => {
  await open(page)
  await button(page, "Coral").click()
  const start = button(page, "Start ride")
  await expect(start).toHaveCSS("background-color", "rgb(255, 115, 88)")
  const radius = page.getByRole("slider", { name: "Corner radius" })
  await radius.press("Home")
  await expect(start).toHaveCSS("border-radius", "0px")
  await button(page, "Compare versions").click()
  await button(page, "V1").click()
  await expect(start).toHaveCSS("border-radius", "10px")
  await expect(button(page, "Place comment")).toBeDisabled()
  await button(page, "V2").click()
  await expect(start).toHaveCSS("border-radius", "0px")
  await expect(button(page, "Approve frame")).toBeDisabled()
  await button(page, "Request changes").click()
  await expect(page.getByRole("alert")).toContainText("Describe")
  await page.getByRole("textbox", { name: "Review feedback" }).fill("Check the route")
  await button(page, "Request changes").click()
  await expect(page.getByText(/Check the route/)).toBeVisible()
  await button(page, "View comments").click()
  await page.getByRole("textbox", { name: "Reply to thread" }).fill("Checked")
  await button(page, "Post").click()
  await expect(page.getByText("Checked")).toBeVisible()
  await button(page, "Resolve").click()
  await button(page, "Review").click()
  await button(page, "Approve frame").click()
  await expect(button(page, "Approve frame")).toBeDisabled()
  await button(page, "Inspector").click()
  await button(page, "Reset layer").click()
  await expect(start).toHaveCSS("background-color", "rgb(213, 250, 99)")
  await button(page, "Review").click()
  await expect(page.getByText("Design changed · Review again")).toBeVisible()
  await fits(page)
})
test("pins at the clicked point and follows transforms, keyboard and page changes", async ({ page }) => {
  await open(page)
  const map = button(page, "Trail map")
  const bounds = (await map.boundingBox())!
  await button(page, "Place comment").click()
  await map.click({ position: { x: bounds.width * 0.29, y: bounds.height * 0.47 } })
  await page.getByRole("textbox", { name: "New comment" }).fill("Which fork?")
  await button(page, "Post").click()
  const pin = button(page, "Pin 2 · Trail map")
  async function anchored() {
    const box = (await map.boundingBox())!,
      marker = (await pin.boundingBox())!
    expect(Math.abs(marker.x - (box.x + box.width * 0.29))).toBeLessThan(2)
    expect(Math.abs(marker.y + marker.height - (box.y + box.height * 0.47))).toBeLessThan(2)
  }
  await anchored()
  await button(page, "Zoom in").click()
  await anchored()
  await button(page, "Pan").click()
  const mid = await map.boundingBox()
  await page.mouse.move(605, 335)
  await page.mouse.down()
  await page.mouse.move(660, 403, { steps: 4 })
  await page.mouse.up()
  await expect.poll(async () => (await map.boundingBox())!.x - mid!.x).toBeCloseTo(55, 0)
  await anchored()
  await page.keyboard.press("Escape")
  await expect(button(page, "Select")).toHaveAttribute("aria-pressed", "true")
  await button(page, "On the road").click()
  await expect(button(page, "Current speed")).toHaveAttribute("aria-pressed", "true")
  await button(page, "Planning").click()
  await pin.click()
  await expect(page.getByText("Which fork?")).toBeVisible()
  await button(page, "Inspector").click()
  await page.getByRole("treeitem", { name: "Ridge illustration" }).click()
  await expect(button(page, "Ridge illustration")).toHaveAttribute("aria-pressed", "true")
  await button(page, "Float panel").click()
  await button(page, "Dock panel to side").click()
  await button(page, "Close panel").click()
  await button(page, "Inspector").click()
  await expect(page.getByRole("slider")).toBeVisible()
  await fits(page)
})
test.describe("responsive review", () => {
  test.use({ hasTouch: true, contextOptions: { reducedMotion: "reduce" } })
  for (const width of [320, 390, 768, 1024, 1440])
    test("review at " + width, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 740 : width === 390 ? 844 : 900 })
      await open(page, "zh-CN")
      const close = async () => {
        if (width < 960) {
          await page.keyboard.press("Escape")
          await expect(page.getByRole("dialog")).toHaveCount(0)
        }
      }
      await fits(page)
      await button(page, "检查器").tap()
      await button(page, "珊瑚").tap()
      await fits(page)
      await close()
      await expect(button(page, "开始骑行")).toHaveCSS("background-color", "rgb(255, 115, 88)")
      await button(page, "放置批注").tap()
      await button(page, "开始骑行").tap()
      await page.getByRole("textbox", { name: "新批注" }).fill("保留对比度")
      await close()
      await page.locator(".site-language select").selectOption("en")
      await button(page, "Comments").tap()
      await expect(page.getByRole("textbox", { name: "New comment" })).toHaveValue("保留对比度")
      await button(page, "Post").tap()
      await expect(page.getByText("保留对比度")).toBeVisible()
      await close()
      await button(page, "Review").tap()
      await button(page, "V1").tap()
      await fits(page)
      await close()
      await expect(button(page, "Start ride")).toHaveCSS("background-color", "rgb(37, 42, 37)")
      await button(page, "Preview version").tap()
      await expect(button(page, "Start ride")).toHaveCSS("background-color", "rgb(255, 115, 88)")
      if (width < 960) await button(page, "Layers").tap()
      await page.getByRole("treeitem", { name: "Ridge illustration" }).tap()
      await expect(button(page, "Ridge illustration")).toHaveAttribute("aria-pressed", "true")
      await button(page, "Next frame").tap()
      await expect(button(page, "Start ride")).toHaveAttribute("aria-pressed", "true")
      await fits(page)
    })
})
test("keeps frame titles, tabs and drawer dismissal clear of overlays", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await open(page)
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 740 : 900 })
    const compact = width < 960
    if (compact) await expect(button(page, "Layers")).toBeVisible()
    await expect
      .poll(() =>
        page.evaluate(() => {
          const nav = document.querySelector(".fg-nav")!.getBoundingClientRect()
          return [...document.querySelectorAll(".fg-caption")].some((c) => {
            const r = c.getBoundingClientRect()
            return (
              r.width > 0 &&
              r.top < nav.bottom &&
              r.bottom > nav.top &&
              r.left < nav.right &&
              r.right > nav.left
            )
          })
        }),
      )
      .toBe(false)
    if (compact) await button(page, "Inspector").click()
    const comments = page.getByRole("radio", { name: "Comments" })
    await expect(comments).toBeVisible()
    await expect
      .poll(() =>
        comments.evaluate(
          (e) => e.parentElement!.querySelector(".limo-segmented-label")!.getBoundingClientRect().height,
        ),
      )
      .toBeLessThan(24)
    if (compact) {
      await button(page, "Coral").click()
      await button(page, "Compare versions").click()
      await page.getByRole("textbox", { name: "Review feedback" }).focus()
      await expect(button(page, "Close")).toBeInViewport()
      await button(page, "Close").click()
      await expect(button(page, "Inspector")).toBeFocused()
    }
  }
})

test("keyboard review, interrupted dock and long feedback under forced colors", async ({ page }) => {
  await open(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  const tree = page.getByRole("tree")
  await tree.focus()
  await tree.press("Home")
  await tree.press("ArrowDown")
  await tree.press("Enter")
  await expect(button(page, "Ridge illustration")).toHaveAttribute("aria-pressed", "true")
  const graphic = button(page, "Ridge illustration")
  await graphic.press("c")
  await graphic.press("Enter")
  await page.getByRole("textbox", { name: "New comment" }).fill("x".repeat(500))
  await button(page, "Post").click()
  await fits(page)
  await button(page, "Float panel").click()
  await button(page, "Dock panel to side").click()
  await expect(page.locator(".fg-dock")).toHaveAttribute("data-mode", "docked")
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" })
  await page.evaluate(() => (document.documentElement.dir = "rtl"))
  await button(page, "Inspector").click()
  await button(page, "Lavender").click()
  await expect(graphic).toHaveCSS("background-color", "rgb(180, 162, 251)")
  await fits(page)
})
if (integrated)
  test("opens source references separately and preserves another case", async ({ page }) => {
    await open(page, "zh-CN")
    await button(page, "源码").click()
    await expect(page.getByRole("region", { name: "FigmaCase.tsx" })).toBeVisible()
    const [tab] = await Promise.all([
      page.waitForEvent("popup"),
      page.locator('.case-references a[href$="/ColorPicker"]').click(),
    ])
    await expect(tab).toHaveURL(/lang=zh-CN#\/components\/ColorPicker/)
    await tab.close()
    await page.keyboard.press("Escape")
    await expect(page.locator(".fg-case")).toBeVisible()
    await page.goto("/?lang=en#/cases/linear")
    await expect(page.locator(".relay-list")).toBeVisible()
  })
