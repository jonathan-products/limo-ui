import { expect, test } from "@playwright/test"

test("visitors can open the playground, follow the docs and use a component deep link", async ({
  page,
}) => {
  const failures: string[] = []
  const loaded = new Set<string>()
  const sameOrigin = (url: string) =>
    new URL(url).origin === new URL(test.info().project.use.baseURL!).origin
  page.on("pageerror", (error) => failures.push(error.message))
  page.on("requestfailed", (request) => {
    if (sameOrigin(request.url())) failures.push(`${request.failure()?.errorText} ${request.url()}`)
  })
  page.on("response", (response) => {
    if (!sameOrigin(response.url())) return
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`)
    if (response.ok()) loaded.add(response.request().resourceType())
  })

  await page.goto("/")
  await expect(page).toHaveURL("/")
  await expect(page.getByRole("heading", { name: "UI for modern applications" })).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  expect([...loaded]).toEqual(expect.arrayContaining(["script", "stylesheet", "font", "image"]))

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Installation" }).click()
  await expect(page).toHaveURL("/#/docs/installation")
  await expect(page.getByRole("heading", { name: "Manual Installation", exact: true })).toBeVisible()
  await expect(page.getByRole("heading", { name: "Install the package" })).toBeVisible()
  // Let the guide's code font finish loading before the deep-link reload can cancel it.
  const code = page.locator("pre code").first()
  await expect(code).toContainText("npm ci")
  const fontLoaded = await code.evaluate(async (element) => {
    const { fontSize, fontFamily } = getComputedStyle(element)
    const faces = await document.fonts.load(`${fontSize} ${fontFamily}`, "npm ci")
    return faces.length > 0 && faces.every((face) => face.status === "loaded")
  })
  expect(fontLoaded).toBe(true)
  await page.getByRole("link", { name: "AI Chat" }).click()
  await expect(page.getByPlaceholder("Ask anything...")).toBeEditable()

  await page.goto("/#/components/Select")
  await page.reload()
  await expect(page).toHaveURL("/#/components/Select")
  const language = page.getByRole("combobox", { name: "Language", exact: true })
  await language.click()
  await page.getByRole("option", { name: "French" }).click()
  await expect(language).toHaveText("French")
  expect(failures).toEqual([])
})

const repository = "https://github.com/jonathan-products/limo-ui"
const repositoryApi = "https://api.github.com/repos/jonathan-products/limo-ui"

test("shows the real zero-star count and keeps the repository link usable on mobile", async ({ page }) => {
  await page.route(repositoryApi, (route) =>
    route.fulfill({ headers: { "access-control-allow-origin": "*" }, json: { stargazers_count: 0 } }),
  )
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/")
  const github = page.getByRole("link", { name: "Limo UI on GitHub, 0 stars" })
  await expect(github).toBeVisible()
  await expect(github).toHaveText("0")
  await expect(github.locator("img")).toHaveAttribute("src", "./github-mark.svg")
  await expect(github).toHaveAttribute("href", repository)
  await expect(page.getByRole("button", { name: "Open navigation" })).toBeInViewport()
})

test("keeps the GitHub link without inventing a count when GitHub rate limits", async ({ page }) => {
  await page.route(repositoryApi, (route) =>
    route.fulfill({
      status: 403,
      headers: { "access-control-allow-origin": "*" },
      json: { message: "API rate limit exceeded" },
    }),
  )
  const response = page.waitForResponse(repositoryApi)
  await page.goto("/")
  expect((await response).status()).toBe(403)
  const github = page.getByRole("link", { name: "Limo UI on GitHub", exact: true })
  await expect(github).toBeVisible()
  await expect(github).toHaveText("")
  await expect(github.locator("img")).toBeVisible()
  await expect(github).toHaveAttribute("href", repository)
})

test("uses a compact star count visually and retains the exact number for assistive technology", async ({
  page,
}) => {
  await page.route(repositoryApi, (route) =>
    route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      json: { stargazers_count: 5542 },
    }),
  )
  await page.goto("/")
  const github = page.getByRole("link", { name: "Limo UI on GitHub, 5,542 stars" })
  await expect(github).toBeVisible()
  await expect(github).toHaveText("5.5k")
  await expect(github.locator("img")).toBeVisible()
})
