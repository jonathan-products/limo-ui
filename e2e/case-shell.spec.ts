import { expect, test } from "@playwright/test"

test.beforeEach(async ({ context }) => {
  await context.route("https://api.github.com/**", (route) =>
    route.fulfill({ json: { stargazers_count: 0 } }),
  )
})

test("returning to Cases restores keyboard position on the launch card", async ({ page }) => {
  await page.setViewportSize({ width: 845, height: 420 })
  await page.goto("/#/cases")
  for (const name of [
    "ChatGPT",
    "Stack AI",
    "Perplexity",
    "v0",
    "Codex",
    "Multica",
    "Orca",
    "Langfuse",
    "OpenCode",
    "Cursor",
    "n8n",
    "Dify",
    "OpenRouter",
    "Supabase",
    "Sentry",
    "PostHog",
    "Airtable",
    "Notion",
    "Slack",
    "Calendly",
    "Figma",
    "Gamma",
    "ElevenLabs",
    "Granola",
    "Raycast",
    "Tide",
  ]) {
    const card = page.getByRole("link", { name, exact: true })
    await card.press("Enter")
    const workspace = page.getByRole("main", { name })
    await expect(workspace).toBeVisible()
    // Lazy cases can move focus as they mount. Finish loading before testing keyboard return.
    await expect(workspace.locator(":scope > .case-message")).toHaveCount(0)
    if (name === "ChatGPT") await page.goBack()
    else await page.getByRole("link", { name: "Cases", exact: true }).press("Enter")
    await expect(card).toBeFocused()
    await expect(card).toBeInViewport({ ratio: 1 })
    expect((await card.boundingBox())!.y).toBeGreaterThan(64)
  }
})

test("Source starts on the file, keeps long lines readable and handles rapid changes", async ({ page }) => {
  await page.goto("/#/cases/linear")
  const source = page.getByRole("button", { name: "Source", exact: true })
  // A deep link renders the disabled toolbar before the lazy case registry arrives.
  await expect(source).toBeEnabled()
  await source.press("Enter")
  const drawer = page.getByRole("dialog", { name: "Source code" })
  const files = drawer.getByLabel("Source file")
  await expect(files).toBeFocused()
  const code = drawer.getByRole("region", { name: "LinearCase.tsx" })
  await expect(code).toBeVisible()
  const wrap = drawer.getByRole("button", { name: "Wrap lines" })
  await expect(wrap).toHaveAttribute("aria-pressed", "true")
  await wrap.click()
  await expect(wrap).toHaveAttribute("aria-pressed", "false")
  await files.selectOption({ label: "linear.css" })
  await files.selectOption({ label: "IssueDetail.tsx" })
  await expect(drawer.locator("code")).toContainText("function IssueDetail")
  await drawer.locator("pre").evaluate((el) => (el.scrollTop = 370))
  await expect(drawer.getByRole("link", { name: "App Shell" })).toHaveAttribute("rel", "noopener")
  await page.keyboard.press("Escape")
  await expect(source).toBeFocused()
  await expect(drawer).toHaveCount(0)
  await source.press("Enter")
  await expect(files).toBeFocused()
  await expect(drawer.getByRole("region", { name: "IssueDetail.tsx" })).toBeVisible()
  await expect(wrap).toHaveAttribute("aria-pressed", "false")
  expect(await drawer.locator("pre").evaluate((el) => el.scrollTop)).toBe(370)
})

test.describe("compact shell", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  const names = [
    "Linear",
    "Stack AI",
    "ChatGPT",
    "Perplexity",
    "v0",
    "Codex",
    "Multica",
    "Orca",
    "Langfuse",
    "OpenCode",
    "Cursor",
    "n8n",
    "Dify",
    "OpenRouter",
    "Supabase",
    "Sentry",
    "PostHog",
    "Airtable",
    "Notion",
    "Slack",
    "Calendly",
    "Figma",
    "Gamma",
    "ElevenLabs",
    "Granola",
    "Raycast",
    "Tide",
  ]
  test("keeps fifteen rows above the fold and every launch and reference reachable by touch", async ({
    page,
  }) => {
    await page.goto("/#/cases")
    await page.evaluate(() => document.fonts.ready)
    const references = page.locator(".case-card .case-links a")
    await expect(references).toHaveCount(names.length * 2)
    await expect(references.nth(29)).toBeInViewport({ ratio: 1 })
    const checkRows = async (from: number, to: number) => {
      const links = page.locator(".case-card .case-links a")
      const unreachable = await links.evaluateAll(
        (all, range) =>
          all
            .slice(range[0] * 2, range[1] * 2)
            .filter((link) => {
              const { left, top, width, height, bottom, right } = link.getBoundingClientRect()
              return (
                width < 44 ||
                height < 44 ||
                top < 0 ||
                bottom > innerHeight ||
                right > innerWidth ||
                link.scrollWidth > link.clientWidth + 1 ||
                !link.contains(document.elementFromPoint(left + width / 2, top + height / 2))
              )
            })
            .map((link) => link.id),
        [from, to],
      )
      expect(unreachable).toEqual([])
      const cards = page.locator(".case-card")
      for (let index = from; index < to; index++) {
        const entry = cards.nth(index).locator('a[href^="#/cases/"]')
        await expect(entry).toBeInViewport({ ratio: 1 })
        expect(
          await entry.evaluate((el) => {
            const { x, y, width, height } = el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(x + width / 2, y + height / 2))
          }),
        ).toBe(true)
      }
    }
    await checkRows(0, 15)
    await references.last().scrollIntoViewIfNeeded()
    await checkRows(15, names.length)
    await expect(references.last()).toBeInViewport({ ratio: 1 })
  })

  // Keep the same touch journey across multiple workspaces without a growing per-test time budget.
  const batchSize = 5
  for (let start = 0; start < names.length; start += batchSize) {
    const batch = names.slice(start, start + batchSize)
    test("Source reserves space for code from " + batch[0] + " to " + batch.at(-1), async ({ page }) => {
      await page.goto("/#/cases")
      await page.evaluate(() => document.fonts.ready)
      for (const name of batch) {
        const entry = page.getByRole("link", { name, exact: true })
        await entry.tap()
        const toolbar = page.locator(".case-toolbar")
        await expect(toolbar).toBeVisible()
        expect((await toolbar.boundingBox())!.height).toBeLessThanOrEqual(46)
        const source = toolbar.getByRole("button", { name: "Source", exact: true })
        // Wait for the registry to replace its disabled placeholder before measuring controls.
        await expect(source).toBeEnabled()
        await expect(toolbar.getByRole("combobox", { name: "Website language" })).toBeVisible()
        for (const hit of await toolbar.locator("button,a,select").all()) {
          const box = await hit.boundingBox()
          expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44)
        }
        await source.tap()
        const code = page.locator(".case-source pre")
        await expect(code).toBeInViewport({ ratio: 0.99 })
        const rect = await code.boundingBox()
        expect(rect!.y).toBeLessThan(150)
        expect(rect!.height).toBeGreaterThan(400)
        expect(await code.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0)
        const expand = page.getByRole("button", { name: "Expand components" })
        await expand.tap()
        const last = page.locator(".case-references a").last()
        await expect(last).toBeInViewport({ ratio: 1 })
        await page.getByRole("button", { name: "Collapse components" }).tap()
        await expect(expand).toBeVisible()
        await page
          .getByRole("dialog", { name: "Source code" })
          .getByRole("button", { name: "Close", exact: true })
          .tap()
        await page.getByRole("link", { name: "Cases", exact: true }).tap()
      }
    })
  }
})

test("clipboard failure fits a narrow reader with reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw Error("Denied")
        },
      },
    }),
  )
  await page.goto("/#/cases/chatgpt")
  await page.getByRole("button", { name: "Source", exact: true }).click()
  const drawer = page.getByRole("dialog", { name: "Source code" })
  await drawer.getByRole("button", { name: "Copy code", exact: true }).click()
  const feedback = drawer.getByRole("button", { name: "Select and copy manually" })
  await expect(feedback).toBeVisible()
  expect(await feedback.evaluate((el) => el.scrollHeight - el.clientHeight)).toBe(0)
  expect(await drawer.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0)
  await drawer.getByRole("button", { name: "Expand components" }).click()
  expect(await drawer.locator(".case-reader").evaluate((el) => el.getAnimations().length)).toBe(0)
})
