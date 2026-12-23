import { expect, test, type Page } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/**", (r) => r.fulfill({ json: { stargazers_count: 0 } }))
})
const search = (page: Page) => page.getByRole("searchbox", { name: "Search cases" })
const group = (page: Page) => page.getByRole("combobox", { name: "Filter by group" })
const launch = (page: Page, name: string) => page.getByRole("link", { name, exact: true })

test("search intersects the group and keeps the filtered launch in view when returning", async ({
  page,
}) => {
  await page.goto("/#/cases")
  await expect(page).toHaveTitle("Cases · Limo UI")
  await expect(search(page)).toBeVisible({ timeout: 1500 })
  await group(page).selectOption("engineering")
  await search(page).fill("  run TRACE ")
  await expect(page.locator(".case-card h3")).toHaveText(["Codex", "Multica", "Orca"])
  const traceLinks = page.locator(".case-card").getByRole("link", { name: "Run Trace" })
  await expect(traceLinks).toHaveCount(3)
  for (const link of await traceLinks.all())
    await expect(link).toHaveAttribute("href", "#/components/RunTrace", { timeout: 1400 })
  await expect(launch(page, "ChatGPT")).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Creation & productivity" })).toHaveCount(0)
  await launch(page, "Codex").press("Enter")
  await expect(page.getByRole("button", { name: "Review & apply" })).toBeVisible()
  await page.goBack()
  await expect(launch(page, "Codex")).toBeFocused()
  await expect(launch(page, "Codex")).toBeInViewport({ ratio: 1 })
  await expect(search(page)).toHaveValue("  run TRACE ")
  await expect(group(page)).toHaveValue("engineering")
  await page.keyboard.press("Control+k")
  await page.getByPlaceholder("Search components…").fill("Perplexity")
  await page.getByRole("option", { name: "Perplexity" }).click()
  await launch(page, "Cases").click()
  await expect(launch(page, "Perplexity")).toBeFocused()
  await expect(search(page)).toHaveValue("")
  await expect(group(page)).toHaveValue("")
})

test("planning data loads with the directory and never creates a case route", async ({ page }) => {
  const assets: Promise<string>[] = []
  page.on("response", (response) => {
    if (["script", "stylesheet"].includes(response.request().resourceType())) assets.push(response.text())
  })
  const proposals = async () =>
    (await Promise.all(assets)).some(
      (text) => text.includes("Figma") && text.includes("Granola") && text.includes("ElevenLabs"),
    )
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  expect(await proposals()).toBe(false)
  for (const entry of [
    "MulticaCase.tsx",
    "OrcaCase.tsx",
    "LangfuseCase.tsx",
    "OpenCodeCase.tsx",
    "CursorCase.tsx",
    "N8nCase.tsx",
    "DifyCase.tsx",
    "OpenRouterCase.tsx",
    "SupabaseCase.tsx",
    "SentryCase.tsx",
    "PostHogCase.tsx",
    "AirtableCase.tsx",
    "NotionCase.tsx",
    "SlackCase.tsx",
    "CalendlyCase.tsx",
  ]) {
    expect(
      (await Promise.all(assets)).some((text) => text.includes(entry)),
      entry,
    ).toBe(false)
  }
  expect((await Promise.all(assets)).some((text) => text.includes("Queue edits on the device"))).toBe(false)
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" }).click()
  await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
  await expect(launch(page, "Linear")).toBeVisible()
  expect(await proposals()).toBe(true)
  for (const path of ["figma", "granola", "elevenlabs"]) {
    await page.goto("/#/cases/" + path)
    await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
    await expect(page.locator('main a[href="#/cases/' + path + '"]')).toHaveCount(0)
  }
})

test.describe("touch search", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 740 },
    contextOptions: { reducedMotion: "reduce" },
  })
  test("clears a missing result, keeps native input focus and finds a planned workflow", async ({
    page,
  }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Open navigation" }).tap()
    await page.getByRole("dialog").getByRole("link", { name: "Cases" }).tap()
    await expect(search(page)).toBeVisible({ timeout: 1500 })
    await expect(search(page)).toHaveCSS("font-size", "16px")
    await group(page).selectOption("engineering")
    await search(page).fill("ElevenLabs")
    await expect(page.getByText("No matching cases")).toBeVisible()
    await page.getByRole("button", { name: "Reset filters" }).tap()
    await expect(search(page)).toBeFocused()
    await expect(group(page)).toHaveValue("")
    await search(page).fill("ElevenLabs")
    await expect(page.locator("#case-roadmap h3")).toHaveText(["ElevenLabs"])
    await expect(page.locator(".case-card")).toHaveCount(0)
    await expect(launch(page, "Waveform Player")).toBeVisible()
    await search(page).press("Escape")
    await expect(search(page)).toBeFocused()
    await expect(page.locator(".case-card")).toHaveCount(21)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })

  test("returns from a roadmap component to the exact documentation link", async ({ page }) => {
    await page.goto("/#/cases")
    await page.getByRole("button", { name: "5 upcoming" }).tap()
    const reference = page.locator("#case-roadmap a").last()
    const href = await reference.getAttribute("href")
    await reference.tap()
    await expect(page).toHaveURL("/" + href)
    await expect(page.locator("#case-roadmap")).toHaveCount(0)
    await page.goBack()
    await expect(reference).toBeFocused({ timeout: 1300 })
    await expect(reference).toBeInViewport({ ratio: 1 })
  })
})

test("carries a bilingual search into a workspace and opens localized docs without losing edits", async ({
  page,
}) => {
  await page.goto("/?lang=en#/")
  await page.locator(".home-cases-header a").click()
  await group(page).selectOption("engineering")
  await search(page).fill("工作树")
  const language = page.locator(".site-language select")
  await language.selectOption("zh-CN")
  await expect(page.getByRole("searchbox", { name: "搜索案例" })).toHaveValue("工作树")
  await expect(page.getByRole("combobox", { name: "按类别筛选" })).toHaveValue("engineering")
  await launch(page, "Orca").click()
  await expect(page).toHaveURL(/\?lang=zh-CN#\/cases\/orca$/)
  const draft = "Check the fare logic"
  await page.getByLabel("询问智能体").fill(draft)
  const source = page.getByRole("button", { name: "源码", exact: true })
  await source.click()
  const drawer = page.getByRole("dialog", { name: "源代码" })
  await expect(drawer.getByLabel("源文件", { exact: true })).toBeFocused()
  await expect(drawer.locator("pre")).toContainText("export function OrcaCase")
  const link = drawer.locator('a[href$="#/components/DiffViewer"]')
  await expect(link).toHaveAttribute("target", "_blank")
  const [reference] = await Promise.all([page.waitForEvent("popup"), link.click()])
  await expect(reference).toHaveURL(/\?lang=zh-CN#\/components\/DiffViewer$/)
  await expect(reference.locator("html")).toHaveAttribute("lang", "zh-CN")
  await reference.close()
  await page.keyboard.press("Escape")
  await expect(source).toBeFocused()
  await language.selectOption("en")
  await expect(page.getByLabel("Ask agent")).toHaveValue(draft)
  await page.goBack()
  await expect(page).toHaveURL(/\?lang=zh-CN#\/cases$/)
  await expect(launch(page, "Orca")).toBeFocused()
  await expect(page.getByRole("searchbox", { name: "搜索案例" })).toHaveValue("工作树")
  await page.goForward()
  await expect(page).toHaveURL(/\?lang=en#\/cases\/orca$/)
  await expect(page.getByLabel("Ask agent")).toBeVisible()
})
