import { expect, test, type Page } from "@playwright/test"

test.beforeEach(async ({ context }) => {
  await context.route("https://api.github.com/**", (route) =>
    route.fulfill({ json: { stargazers_count: 0 } }),
  )
})
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true })
const enter = async (page: Page, name: string) => {
  await page.goto("/")
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" }).click()
  await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
  await page.getByRole("link", { name, exact: true }).click()
  await expect(page.getByRole("main", { name })).toBeVisible()
}

test("Command+K follows the current workspace and never opens a second palette", async ({ page }) => {
  await page.goto("/")
  const global = page.getByPlaceholder("Search components…")
  const chat = page.getByRole("dialog", { name: "Search chats" })
  const commands = page.getByRole("dialog", { name: "Commands" })
  for (const name of ["Linear", "ChatGPT", "Stack AI"]) {
    await page.keyboard.press("Meta+k")
    await global.fill(name)
    await page.getByRole("option", { name, exact: true }).click()
    await expect(page.getByRole("main", { name })).toBeVisible()
    const origin =
      name === "Linear"
        ? page.getByRole("button", { name: /RLY-128/ })
        : name === "ChatGPT"
          ? page.getByRole("textbox", { name: "Message" })
          : button(page, "Analyze feedback")
    await origin.focus()
    await page.keyboard.press("Meta+k")
    await expect(global).toHaveCount(0)
    if (name !== "Stack AI") {
      const current = name === "Linear" ? commands : chat
      await expect(current).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(origin).toBeFocused()
      await page.keyboard.press("Control+k")
      await expect(current).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(origin).toBeFocused()
    }
    await button(page, "Source").click()
    const source = page.getByRole("dialog", { name: "Source code" })
    await expect(source.getByLabel("Source file")).toBeFocused()
    await page.keyboard.press("Meta+k")
    await expect(page.getByRole("dialog")).toHaveCount(1)
    await expect(source).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(button(page, "Source")).toBeFocused()
    await page.getByRole("link", { name: "Cases", exact: true }).click()
    await expect(page.getByRole("link", { name, exact: true })).toBeFocused()
  }
})

test("Folio ignores keyboard commands originating in the site toolbar", async ({ page }) => {
  await enter(page, "ChatGPT")
  await expect(page.getByRole("textbox", { name: "Message" })).toBeVisible()
  const theme = button(page, "Switch to dark theme")
  await theme.press("Meta+k")
  await expect(theme).toBeFocused()
  await expect(page.getByRole("dialog")).toHaveCount(0)
})

test("a failed step can retry, stop and restart the full workflow with a clean checklist", async ({
  page,
}) => {
  await enter(page, "Stack AI")
  await expect(button(page, "Test step")).toBeVisible()
  await page.clock.install()
  const step = async (count: number) => {
    for (let i = 0; i < count; i++) await page.clock.runFor(450)
  }
  await page.getByRole("switch").click()
  await button(page, "Test step").click()
  await step(3)
  await expect(page.getByRole("alert")).toContainText("timed out")
  await button(page, "Retry").click()
  await step(1)
  await expect(page.getByText("3 of 3 complete")).toBeVisible()
  await button(page, "Run workflow").click()
  await step(4)
  await button(page, "Stop run").click()
  await step(8)
  await expect(page.getByText("Run stopped", { exact: true })).toBeVisible()
  await expect(button(page, "Review queue Pending")).toBeVisible()
  await button(page, "Run workflow").click()
  const out = page.getByRole("region", { name: "Output preview" })
  await expect(out).toHaveCount(0)
  await step(5)
  await expect(page.getByText("Run complete", { exact: true })).toBeVisible()
  await expect(out).toContainText("☐ Teams want a shared inbox.")
  await expect(out).not.toContainText("☐ Key findings")
  expect((await out.innerText()).match(/☐/g)).toHaveLength(2)
})

test("cancelling Create from a Linear command returns to the invoking row", async ({ page }) => {
  await enter(page, "Linear")
  const row = page.getByRole("button", { name: /RLY-127/ })
  await row.press("Meta+k")
  const search = page.getByRole("combobox", { name: /Find an issue/ })
  await search.fill("Create issue")
  await search.press("Enter")
  await expect(page.getByRole("textbox", { name: "Issue title" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(row).toBeFocused()
})

test("the issue preview follows the workspace and compact actions have visible labels", async ({
  page,
}) => {
  await page.goto("/#/cases")
  const preview = page.locator('.case-art[data-project="linear"]')
  await expect(preview).toContainText("Polish onboarding transitions")
  await expect(preview).toContainText("MC")
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole("link", { name: "Linear", exact: true }).click()
  const commands = button(page, "Commands")
  await expect(commands).toHaveText(/Commands/, { useInnerText: true })
  await commands.click()
  await expect(page.getByRole("dialog", { name: "Commands" })).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(commands).toBeFocused()
})

test("compact inspectors label their return path without clipping adjacent tabs", async ({ page }) => {
  await page.goto("/#/cases/stack-ai")
  await page.setViewportSize({ width: 390, height: 844 })
  await button(page, "Show inspector").click()
  const back = button(page, "Back to canvas")
  await expect(back).toHaveText(/Canvas/, { useInnerText: true })
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 844 })
    await expect(back).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole("radio", { name: "Test data" })).toBeInViewport({ ratio: 1 })
    expect(await page.locator(".sa-inspector-tabs").evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
  }
  await back.click()
  await expect(button(page, "Analyze feedback")).toBeFocused()
})

test("cancelling Create after leaving bulk mode returns to the persistent selection control", async ({
  page,
}) => {
  await enter(page, "Linear")
  const toggle = button(page, "Select issues")
  await toggle.click()
  await button(page, "Select all").press("c")
  await expect(page.getByRole("textbox", { name: "Issue title" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(toggle).toBeFocused()
})

for (const [name, slug, field] of [
  ["Perplexity", "perplexity", "Research question"],
  ["v0", "v0", "Describe a change"],
  ["Codex", "codex", "Search tasks"],
] as const) {
  test(`${name} deep links and shortcuts keep the active case in charge`, async ({ page }) => {
    await page.goto("/")
    await page.keyboard.press("Control+k")
    const search = page.getByPlaceholder("Search components…")
    await search.fill(name)
    await page.getByRole("option", { name, exact: true }).click()
    await expect(page).toHaveURL(new RegExp("#/cases/" + slug + "$"))
    await page.reload()
    await expect(page).toHaveTitle(name + " · Limo UI")
    const input = page.getByLabel(field, { exact: true })
    await input.fill("Keep my draft")
    await page.keyboard.press("Meta+k")
    await expect(search).toHaveCount(0)
    await expect(input).toBeFocused()
    await button(page, "Source").click()
    await page.keyboard.press("Control+k")
    await expect(page.getByRole("dialog")).toHaveCount(1)
    await page.keyboard.press("Escape")
    await expect(button(page, "Source")).toBeFocused()
    await expect(input).toHaveValue("Keep my draft")
    await page.getByRole("link", { name: "Cases", exact: true }).click()
    await expect(page.getByRole("link", { name, exact: true })).toBeFocused()
  })
}
