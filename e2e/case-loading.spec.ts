import { expect, test, type Page, type Route } from "@playwright/test"

test.beforeEach(async ({ page }) => {
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: { stargazers_count: 0 } }))
})

// Inspect the delivered files, not their names. A source file and its compiled view can share a stem.
function observeCaseAssets(page: Page) {
  const requests: Promise<string>[] = []
  page.on("response", (response) => {
    if (["script", "stylesheet"].includes(response.request().resourceType())) requests.push(response.text())
  })
  return async () => {
    const files = await Promise.all(requests)
    return [
      "relay-case",
      "stack-ai-case",
      "folio-case",
      "quarry-report",
      "vb-studio",
      "pw-case",
      "td-case",
      "oc-ide",
      "lf-case",
      "sb-case",
      "pc-ide",
      "sw-case",
      "pf-case",
      "br-app",
      "gv-case",
      "at-case",
      "it-analysis",
      "fl-case",
      "fn-case",
      "cp-app",
      "mr-case",
      "fg-case",
      "pr-app",
      "sn-case",
      "gn-case",
      "gl-top",
      "export function LinearCase(",
      "export function Dashboard(",
    ].filter((marker) => files.some((file) => file.includes(marker)))
  }
}

test("home and Cases defer workspace assets and Source loads text separately", async ({ page }) => {
  const loaded = observeCaseAssets(page)
  const resources = new Set<string>()
  page.on("request", (request) => {
    if (["script", "stylesheet"].includes(request.resourceType())) resources.add(request.url())
  })
  await page.goto("/")
  const cases = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" })
  await expect(cases).toBeVisible()
  expect(await loaded()).toEqual([])
  // The original six-workspace build requested 12 scripts and styles in total.
  expect(resources.size).toBeLessThanOrEqual(12)
  await cases.click()
  await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
  const launch = page.getByRole("link", { name: "Linear", exact: true })
  await expect(launch).toBeVisible()
  expect(await loaded()).toEqual([])
  await launch.click()
  await expect(page.getByRole("button", { name: "New issue", exact: true })).toBeVisible()
  expect(await loaded()).toEqual(["relay-case"])
  await page.getByRole("button", { name: "Source", exact: true }).click()
  await expect(page.getByRole("region", { name: "LinearCase.tsx" })).toBeVisible()
  expect(await loaded()).toEqual(["relay-case", "export function LinearCase("])
})

test("a missing workspace chunk keeps navigation available and reloads the same deep link", async ({
  page,
}) => {
  await page.goto("/#/cases")
  const launch = page.getByRole("link", { name: "Linear", exact: true })
  await expect(launch).toBeVisible()
  await page.route("**/*.js", (route) => route.abort())
  await launch.click()
  await expect(page.getByRole("alert")).toContainText("Linear")
  await expect(page.getByRole("link", { name: "Cases", exact: true })).toBeVisible()
  await page.unroute("**/*.js")
  await page.getByRole("button", { name: "Reload page" }).press("Enter")
  await expect(page).toHaveURL(/#\/cases\/linear$/)
  await expect(page.getByRole("button", { name: "New issue", exact: true })).toBeVisible()
})

test.describe("touch control parity", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } })

  test("lazy styles retain readable search and the full selection icon", async ({ page }) => {
    await page.goto("/#/cases/linear")
    await expect(page.getByRole("searchbox", { name: "Search issues" })).toHaveCSS("font-size", "16px")
    const toggle = page.getByRole("button", { name: "Select issues" })
    await expect(toggle).toHaveCSS("padding-inline-start", "0px")
    await expect(toggle.locator("svg")).toHaveCSS("width", "17px")
  })
})

test("workspace styles keep the inspector's original segmented control geometry", async ({ page }) => {
  await page.goto("/#/cases/stack-ai")
  const tabs = page.getByRole("radiogroup", { name: "Inspector view" })
  await expect(tabs).toHaveCSS("padding", "4px")
  await expect(tabs).toHaveCSS("gap", "4px")
})

test("leaving while a workspace loads restores focus without a late mount", async ({ page }) => {
  await page.goto("/#/cases")
  const launch = page.getByRole("link", { name: "Linear", exact: true })
  await expect(launch).toBeVisible()
  let resume!: () => void
  const waiting = new Promise<void>((resolve) => {
    resume = resolve
  })
  const delay = async (route: Route) => {
    await waiting
    await route.continue()
  }
  await page.route("**/*.js", delay, { times: 1 })
  const pending = page.waitForRequest("**/*.js")
  const message = page.getByRole("textbox", { name: "Message" })
  try {
    await launch.press("Enter")
    await pending
    await expect(page.getByRole("status")).toContainText("Loading Linear")
    await page.getByRole("link", { name: "Cases", exact: true }).press("Enter")
    await expect(launch).toBeFocused()
    await page.getByRole("link", { name: "ChatGPT", exact: true }).click()
    await message.fill("Keep this draft")
  } finally {
    resume()
  }
  const response = await (await pending).response()
  expect(response?.ok()).toBe(true)
  await response?.finished()
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))),
  )
  await expect(page).toHaveURL(/#\/cases\/chatgpt$/)
  await expect(message).toHaveValue("Keep this draft")
  await expect(message).toBeFocused()
  await expect(page.getByRole("button", { name: "New issue", exact: true })).toHaveCount(0)
})

test("v0 opens only the requested view and reads Dashboard source on demand", async ({ page }) => {
  const loaded = observeCaseAssets(page)
  await page.goto("/")
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" }).click()
  await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
  await page.getByRole("link", { name: "v0", exact: true }).click()
  await expect(page.getByRole("button", { name: "Export CSV" })).toBeVisible()
  expect(await loaded()).toEqual(["vb-studio"])
  await page.getByRole("radio", { name: "Code", exact: true }).click()
  await expect(page.getByLabel("JSON code")).toBeVisible()
  expect(await loaded()).toEqual(["vb-studio"])
  await page.getByRole("treeitem", { name: "Dashboard.tsx" }).click()
  await expect(page.getByLabel("TSX code")).toContainText("function Dashboard")
  expect(await loaded()).toEqual(["vb-studio", "export function Dashboard("])
})

test("a cold launch keeps workspace controls while the case index is unavailable", async ({ page }) => {
  await page.goto("/")
  const launch = page.locator("#home-launch-linear")
  await expect(launch).toBeVisible()
  let resume!: () => void
  const stalled = new Promise<void>((resolve) => {
    resume = resolve
  })
  await page.route("**/*.js", async (route) => {
    await stalled
    await route.abort()
  })
  try {
    await launch.press("Enter")
    await expect(page.locator("main [role=status]")).toContainText("Loading Linear")
    await page.getByRole("button", { name: "Switch to dark theme" }).press("Enter")
  } finally {
    resume()
  }
  await expect(page.getByRole("alert")).toContainText("Linear")
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeFocused()
  await expect(page.getByRole("link", { name: "Cases", exact: true })).toHaveAttribute("href", "#/cases")
  await page.unroute("**/*.js")
  await page.getByRole("button", { name: "Reload page" }).press("Enter")
  await expect(page.getByRole("button", { name: "New issue", exact: true })).toBeVisible()
})
