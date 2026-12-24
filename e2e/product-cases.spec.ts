import { expect, test, type Page } from "@playwright/test"

const cases = [
  ["Linear", "linear", "LinearCase", "AppShell"],
  ["Stack AI", "stack-ai", "StackAICase", "RunTrace"],
  ["ChatGPT", "chatgpt", "ChatGPTCase", "AIChat"],
] as const

async function openCase(page: Page, name: string, id: string) {
  await page.goto("/")
  if (page.viewportSize()!.width < 840) await page.getByRole("button", { name: "Open navigation" }).click()
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" }).click()
  await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
  await page.getByRole("link", { name, exact: true }).click()
  await expect(page).toHaveURL(new RegExp("#/cases/" + id + "$"))
  await page.reload()
  await expect(page.getByRole("main", { name })).toBeVisible()
  await expect(page).toHaveTitle(name + " · Limo UI")
  const primary = id === "linear" ? "New issue" : id === "stack-ai" ? "Run workflow" : "Message"
  await expect(
    page.getByRole(id === "chatgpt" ? "textbox" : "button", { name: primary, exact: true }),
  ).toBeVisible()
}

test.beforeEach(async ({ context }) => {
  await context.route("https://api.github.com/**", (route) =>
    route.fulfill({ json: { stargazers_count: 0 } }),
  )
})

for (const [name, id, entry, component] of cases) {
  test(name + " opens from the site and exposes the implementation and docs", async ({ page }, info) => {
    await openCase(page, name, id)
    const main = page.getByRole("main")
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ animations: "disabled", path: info.outputPath(id + ".png") })
    if (id === "linear") {
      await page.getByRole("button", { name: /New issue/ }).click()
      await page.getByRole("textbox", { name: "Issue title" }).fill("Offline import")
      await page.getByRole("button", { name: "Create issue" }).click()
      await expect(page.getByRole("heading", { name: "Offline import" })).toBeFocused()
    } else if (id === "stack-ai") {
      await page.getByRole("button", { name: "Run workflow" }).click()
      await expect(page.getByText("Run complete", { exact: true })).toBeVisible()
      await expect(page.getByRole("region", { name: "Output preview" })).toBeVisible()
    } else {
      const input = page.getByRole("textbox", { name: "Message" })
      await input.fill("A forest theme")
      await input.press("Enter")
      await page.getByRole("button", { name: "Stop response" }).click()
      await expect(page.getByRole("button", { name: "Regenerate response" })).toBeVisible()
      await input.fill("Keep this unsent palette note")
    }
    await expect.poll(() => main.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1)
    const source = page.getByRole("button", { name: "Source", exact: true })
    await source.click()
    const drawer = page.getByRole("dialog", { name: "Source code" })
    await expect(drawer.locator("code")).toContainText("function " + entry)
    await drawer.getByLabel("Source file").selectOption({ label: id + ".css" })
    await expect(drawer.locator("code")).toContainText("var(--limo-")
    await page.keyboard.press("Escape")
    await expect(source).toBeFocused()
    await source.click()
    const docsLink = drawer.locator('a[href="#/components/' + component + '"]')
    await expect(docsLink).toHaveAttribute("target", "_blank")
    const [docs] = await Promise.all([page.waitForEvent("popup"), docsLink.click()])
    await expect(docs).toHaveURL(new RegExp("#/components/" + component + "$"))
    await expect(docs.locator("main.detail")).toBeVisible()
    await docs.close()
    await expect(page).toHaveURL(new RegExp("#/cases/" + id + "$"))
    await page.keyboard.press("Escape")
    await expect(source).toBeFocused()
    if (id === "linear") {
      await expect(page.getByRole("heading", { name: "Offline import" })).toBeVisible()
    } else if (id === "stack-ai") {
      await expect(page.getByRole("region", { name: "Output preview" })).toBeVisible()
    } else {
      await expect(page.getByRole("button", { name: "Regenerate response" })).toBeVisible()
      await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue(
        "Keep this unsent palette note",
      )
    }
    await page.getByRole("link", { name: "Cases", exact: true }).click()
    await expect(page).toHaveURL(/#\/cases$/)
  })
}

test.describe("touch workspaces", () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 780 } })
  for (const [name, id] of cases) {
    test(name + " uses the available space in dark mode", async ({ page }, info) => {
      await openCase(page, name, id)
      await page.getByRole("button", { name: /Switch to dark theme/ }).click()
      await expect(page.locator("html")).toHaveAttribute("data-limo-theme", "dark")
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ animations: "disabled", path: info.outputPath(id + "-dark.png") })
      const main = page.getByRole("main")
      expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
      if (id === "linear") {
        await page.getByRole("button", { name: /RLY-127/ }).tap()
        await expect(page.getByRole("textbox", { name: "Comment" })).toBeInViewport()
      } else if (id === "chatgpt") {
        await expect(page.getByRole("textbox", { name: "Message" })).toBeInViewport({ ratio: 1 })
        await page.getByRole("button", { name: "Open conversations" }).tap()
        await page.getByRole("button", { name: "Rose garden invitations" }).tap()
        await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused()
      } else {
        await page.getByRole("button", { name: "Customer notes", exact: true }).tap()
        await page.getByRole("button", { name: "Show inspector" }).tap()
        await expect(page.getByLabel("Node name")).toHaveValue("Customer notes")
        await expect(page.getByLabel("Node name")).toBeInViewport()
        await page.getByRole("button", { name: "Back to canvas" }).tap()
        await expect(page.getByRole("button", { name: "Customer notes", exact: true })).toBeFocused()
      }
    })
  }
})

test("the active workflow example stays visible in a short desktop sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 845, height: 350 })
  await page.goto("/#/components/WorkflowSurface")
  const index = page.getByRole("navigation", { name: "Component index" })
  await expect(index.getByRole("link", { name: "Workflow Surface", exact: true })).toBeInViewport({
    ratio: 0.99,
  })
  await expect(page.getByRole("heading", { name: "Workflow Surface", level: 1 })).toBeInViewport()
})

test("compact views retain the issue heading and the chat actions", async ({ page }) => {
  await page.setViewportSize({ width: 224, height: 780 })
  await page.goto("/#/cases/linear")
  await expect(page.getByRole("heading", { level: 2, name: "All issues" })).toHaveCount(1)
  await page.goto("/#/cases/chatgpt")
  const main = page.getByRole("main")
  await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible()
  expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await expect(page.locator(".limo-send")).toBeInViewport({ ratio: 1 })
  const swatches = page.locator(".folio-colors button")
  await expect(swatches.first()).toBeVisible()
  expect(
    await swatches.evaluateAll((items) => items.every((el) => el.scrollWidth <= el.clientWidth + 1)),
  ).toBe(true)
})
