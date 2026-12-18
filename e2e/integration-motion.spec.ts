import { expect, test, type Locator, type Page } from "@playwright/test"

async function openPanel(page: Page, name: string, selector: string) {
  await page.goto("/#/components/" + name)
  const panel = page.locator(selector)
  await expect(panel).toHaveAttribute("style", /height:/)
  await page.addStyleTag({ content: selector + " { --limo-duration: 2s }" })
  const before = await panel.evaluate((element) => element.getBoundingClientRect().height)
  return { panel, before }
}

async function inspectTransition(panel: Locator, before: number, direction: "grow" | "shrink") {
  await expect(panel).toHaveAttribute("data-limo-resizing", "")
  const { mid, after } = await panel.evaluate((element) => {
    const transition = element
      .getAnimations()
      .find((item) => item instanceof CSSTransition && item.transitionProperty === "height")!
    transition.pause()
    transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.2
    const mid = element.getBoundingClientRect().height
    transition.finish()
    return { mid, after: element.getBoundingClientRect().height }
  })
  expect(after > before).toBe(direction === "grow")
  expect(mid).toBeGreaterThan(Math.min(before, after))
  expect(mid).toBeLessThan(Math.max(before, after))
}

for (const [component, label, empty] of [
  ["IntegrationDirectory", "Search integrations", "No matching integrations."],
  ["AuditLog", "Search audit events", "No matching events."],
]) {
  test(component + " filters immediately while the results resize", async ({ page }) => {
    const { panel, before } = await openPanel(page, component, ".limo-integration-matches")
    const search = page.getByRole("searchbox", { name: label })
    await search.fill("no-such-integration")
    await expect(search).toBeFocused()
    await expect(panel.getByRole("status")).toHaveText(empty)
    await inspectTransition(panel, before, "shrink")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await search.clear()
    await expect(panel.getByRole("listitem")).toHaveCount(3)
    await expect(panel).toHaveCSS("transition-duration", "0s")
  })
}

test("transport changes make the right fields immediately available", async ({ page }) => {
  const { panel, before } = await openPanel(
    page,
    "MCPServerSetup",
    ".limo-integration-editor > .limo-adaptive",
  )
  const select = panel.getByRole("combobox", { name: "Transport" })
  await select.focus()
  await select.selectOption("stdio")
  await expect(select).toBeFocused()
  await expect(panel.getByLabel("Endpoint URL")).toHaveCount(0)
  await expect(panel.getByLabel("Command", { exact: true })).toBeEditable()
  await inspectTransition(panel, before, "grow")
})

test("webhook validation expands the editor before the submit button", async ({ page }) => {
  const { panel, before } = await openPanel(
    page,
    "WebhookEditor",
    ".limo-integration-editor > .limo-adaptive",
  )
  await panel.getByLabel("Endpoint URL").fill("http://example.test/webhook")
  await page.getByRole("button", { name: "Save webhook" }).click()
  await expect(panel.getByRole("alert")).toHaveText("Enter a valid HTTPS URL.")
  await inspectTransition(panel, before, "grow")
})

test("adding a key grows the list independently of creation feedback", async ({ page }) => {
  const { panel, before } = await openPanel(page, "APIKeyManager", ".limo-api-keys > .limo-adaptive")
  await page.getByRole("textbox", { name: "Key name" }).fill("Example runner")
  await page.getByRole("button", { name: "Create key" }).click()
  await expect(panel.getByRole("listitem")).toHaveCount(2)
  await inspectTransition(panel, before, "grow")
})
