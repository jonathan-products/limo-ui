import { expect, test } from "@playwright/test"

test("visitors can open the playground, follow the docs and use a component deep link", async ({
  page,
}) => {
  const failures: string[] = []
  const loaded = new Set<string>()
  page.on("pageerror", (error) => failures.push(error.message))
  page.on("requestfailed", (request) => failures.push(`${request.failure()?.errorText} ${request.url()}`))
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`)
    if (response.ok()) loaded.add(response.request().resourceType())
  })

  await page.goto("/")
  await expect(page).toHaveURL("/")
  await expect(page.getByRole("heading", { name: "Design playground" })).toBeVisible()
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  expect([...loaded]).toEqual(expect.arrayContaining(["script", "stylesheet", "font", "image"]))

  await page.getByRole("link", { name: "Get started" }).click()
  await expect(page).toHaveURL("/#/docs")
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
  const language = page.getByRole("combobox", { name: "Language" })
  await language.click()
  await page.getByRole("option", { name: "French" }).click()
  await expect(language).toHaveText("French")
  expect(failures).toEqual([])
})
