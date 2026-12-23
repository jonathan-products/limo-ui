import { expect, test } from "@playwright/test"
import { projects } from "../site/cases/projects"

test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
  await page.goto("/")
})

test("featured case links open real workspaces and lead to the complete directory", async ({ page }) => {
  const featured = page.getByRole("region", { name: "Featured cases" })
  await expect(featured).toBeVisible()
  const linear = featured.getByRole("link", { name: "Linear", exact: true })
  await linear.press("Enter")
  await expect(page).toHaveURL(/#\/cases\/linear$/)
  await expect(page.getByRole("button", { name: "New issue", exact: true })).toBeVisible()
  await page.goBack()
  await expect(linear).toBeFocused()
  await expect(linear).toBeInViewport({ ratio: 1 })
  const all = featured.getByRole("link", { name: /View all cases/ })
  await expect(all).toContainText(String(projects.length))
  await all.click()
  await expect(page).toHaveURL(/#\/cases$/)
  await expect(page.getByRole("heading", { level: 1, name: "Cases" })).toBeVisible()
  await expect(page.locator(".case-card")).toHaveCount(projects.length)
})

test.describe("touch case previews", () => {
  test.use({
    hasTouch: true,
    contextOptions: { reducedMotion: "reduce" },
    viewport: { width: 320, height: 740 },
  })
  test("keeps the case links visible in both themes and opens a preview by touch", async ({ page }) => {
    const featured = page.getByRole("region", { name: "Featured cases" })
    await expect(featured).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const first = featured.getByRole("link", { name: projects[0].name, exact: true })
    await expect(first).toBeInViewport({ ratio: 1 })
    await expect(first).toHaveCSS("transition-duration", "0s")
    await expect(page.getByRole("link", { name: "Get started", exact: true })).toHaveAttribute(
      "href",
      "#/docs/installation",
    )
    await expect(page.locator(".showcase-card")).toHaveCount(3)
    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      for (const theme of ["dark", "light"]) {
        await page.getByRole("button", { name: "Switch to " + theme + " theme" }).tap()
        const links = await featured.getByRole("link").evaluateAll((nodes) =>
          nodes.map((node) => {
            const bounds = node.getBoundingClientRect()
            return (
              bounds.x >= 0 &&
              bounds.right <= innerWidth &&
              bounds.height >= 44 &&
              node.scrollWidth <= node.clientWidth + 1
            )
          }),
        )
        expect(links).toHaveLength(projects.length + 1)
        expect(links.every(Boolean), theme + " " + width).toBe(true)
      }
    }
    await page.setViewportSize({ width: 320, height: 740 })
    await featured.getByRole("link", { name: "ChatGPT", exact: true }).tap({ position: { x: 25, y: 35 } })
    await expect(page.getByRole("textbox", { name: "Message", exact: true })).toBeVisible()
  })
})

test.describe("narrow case directory", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 740 },
    contextOptions: { reducedMotion: "reduce" },
  })
  test("keeps each workflow readable and pairs its two references within one touch row", async ({
    page,
  }) => {
    const featured = page.getByRole("region", { name: "Featured cases" })
    await expect(featured).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const tallCards = await featured
      .locator("article")
      .evaluateAll((cards) =>
        cards
          .filter((card) => card.getBoundingClientRect().height > 130)
          .map((card) => card.querySelector("h3")?.textContent),
      )
    expect.soft(tallCards).toEqual([])
    await featured.getByRole("link", { name: /View all cases/ }).tap()
    await expect(page.locator("#launch-dify")).toBeVisible()
    const clipped = await page.locator(".case-card").evaluateAll((cards) =>
      cards
        .filter((card) => {
          const refs = Array.from(card.querySelectorAll(".case-links a"))
          return (
            refs.length !== 2 ||
            refs[0].getBoundingClientRect().top !== refs[1].getBoundingClientRect().top ||
            refs.some(
              (ref) => ref.scrollWidth > ref.clientWidth + 1 || ref.getBoundingClientRect().height < 44,
            )
          )
        })
        .map((card) => card.querySelector("h3")?.textContent),
    )
    expect(clipped).toEqual([])
  })
})

test("the featured collection keeps component browsing near and returns to the last launch", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const list = page.getByRole("region", { name: "Browse case gallery" })
  await expect(list).toBeVisible()
  expect(
    await list.evaluate((el) => el.scrollHeight > el.clientHeight && el.clientHeight < innerHeight),
  ).toBe(true)
  await list.focus()
  await page.keyboard.press("End")
  const card = list.getByRole("link", { name: "Raycast", exact: true })
  await card.press("Enter")
  await expect(page.locator(".gl-top input")).toBeFocused()
  await page.goBack()
  await expect(card).toBeFocused()
  await expect(card).toBeInViewport({ ratio: 1 })
  await expect(list).toBeInViewport()
})

test("gallery edges signal additional rows without fading keyboard focus or the last row", async ({
  page,
}) => {
  const list = page.getByRole("region", { name: "Browse case gallery" })
  const first = list.locator("a").first()
  const last = list.locator("a").last()
  await expect(first).toBeVisible()
  await expect(list).toHaveAttribute("data-scroll", "start")
  await expect(list).not.toHaveCSS("mask-image", "none")
  await list.evaluate((el) => {
    el.scrollTop = el.scrollHeight / 2
  })
  await expect(list).toHaveAttribute("data-scroll", "middle")
  await list.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await expect(list).toHaveAttribute("data-scroll", "end")
  await last.focus()
  await expect(last).toBeInViewport({ ratio: 1 })
  await expect(list).toHaveCSS("mask-image", "none")
  await first.focus()
  await expect(first).toBeInViewport({ ratio: 1 })
  await expect(list).toHaveAttribute("data-scroll", "start")
  await page.emulateMedia({ forcedColors: "active" })
  await first.blur()
  await expect(list).toHaveCSS("mask-image", "none")
})
