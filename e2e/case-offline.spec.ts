import { copyFileSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { expect, test, type Page } from "@playwright/test"

const workspaces = [
  ["linear", "button", "New issue"],
  ["tide", "textbox", "Poster prompt"],
  ["stack-ai", "button", "Run workflow"],
  ["chatgpt", "textbox", "Message"],
  ["perplexity", "textbox", "Research question"],
  ["v0", "button", "Export CSV"],
  ["codex", "button", "Review & apply"],
  ["multica", "button", "New issue"],
  ["orca", "button", "Run again"],
  ["langfuse", "searchbox", "Search traces"],
  ["opencode", "textbox", "Prompt"],
  ["cursor", "button", "Run checks"],
  ["n8n", "button", "Debug in editor"],
  ["dify", "textbox", "Test query"],
  ["openrouter", "button", "Run simulation"],
  ["supabase", "button", "Open issue 1042"],
  ["sentry", "button", "Resolve"],
  ["posthog", "button", "Retention"],
  ["airtable", "button", "Edit The last lighthouse"],
  ["notion", "button", "AI rewrite"],
  ["slack", "textbox", "Message #night-train"],
  ["calendly", "button", "Schedule"],
  ["figma", "button", "Compare versions"],
  ["gamma", "button", "Outline"],
  ["elevenlabs", "link", "Download WAV"],
  ["granola", "button", "Privacy"],
  ["raycast", "combobox", "Search commands…"],
] as const

async function checkProjectFiles(page: Page) {
  await page.getByRole("radio", { name: "Code", exact: true }).click()
  await expect(page.getByLabel("JSON code")).toContainText('"title"')
  for (const file of ["Dashboard.tsx", "dashboard.css", "model.ts"]) {
    await page.getByRole("treeitem", { name: file, exact: true }).click()
    const code = page.getByLabel(file.split(".")[1].toUpperCase() + " code", { exact: true })
    await expect(code).toBeVisible()
    expect(await code.textContent()).toBe(readFileSync(join("site/cases/v0", file), "utf8"))
  }
}

async function checkSource(page: Page, id: string) {
  const directory = join("site/cases", id)
  const files = readdirSync(directory)
    .filter((name) => !/^(index|preview)\.|\.(spec|test|config)\./.test(name) && /\.(tsx?|css)$/.test(name))
    .sort()
  await page.getByRole("button", { name: "Source", exact: true }).click()
  const drawer = page.getByRole("dialog", { name: "Source code" })
  const selector = drawer.getByLabel("Source file", { exact: true })
  await expect(selector).toBeVisible()
  expect((await selector.locator("option").allTextContents()).sort()).toEqual(files)
  for (const file of files) {
    await selector.selectOption({ label: file })
    const code = drawer.getByRole("region", { name: file, exact: true }).locator("code")
    await expect(code).toBeVisible()
    expect(await code.textContent()).toBe(readFileSync(join(directory, file), "utf8").trim())
  }
}

for (const [id, role, name] of workspaces) {
  test(`offline HTML opens ${id} and embeds its full implementation`, async ({ page, context }, info) => {
    // Move only the HTML so sibling Vite assets cannot mask a missing inline dependency.
    const file = info.outputPath("Limo-UI.html")
    copyFileSync("site-dist/Limo-UI.html", file)
    const url = pathToFileURL(file).href
    const dependencies: string[] = []
    page.on("request", (request) => {
      const target = request.url().split("#")[0]
      if (target !== url && !/^(data|blob):/.test(target)) dependencies.push(target)
    })
    await context.setOffline(true)
    await page.goto(url)
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Cases" }).click()
    await expect(page.getByRole("heading", { name: "Cases", level: 1 })).toBeVisible()
    const launch = page.getByRole("main").locator(`a[href="#/cases/${id}"]`)
    expect(await launch.count(), "Offline launch link for " + id).toBe(1)
    await launch.click()
    await expect(page).toHaveURL(url + "#/cases/" + id)
    await expect(page.getByRole(role, { name, exact: true })).toBeVisible()
    if (id === "v0") await checkProjectFiles(page)
    await checkSource(page, id)
    expect(dependencies).toEqual([])
  })
}

test("offline HTML switches languages and retains choice through hash-only navigation", async ({
  page,
  context,
}, info) => {
  const file = info.outputPath("Limo-UI.html")
  copyFileSync("site-dist/Limo-UI.html", file)
  const url = pathToFileURL(file)
  const external: string[] = []
  page.on("request", (request) => {
    const target = new URL(request.url())
    if (
      !["data:", "blob:"].includes(target.protocol) &&
      (target.protocol !== "file:" || target.pathname !== url.pathname)
    )
      external.push(request.url())
  })
  await context.setOffline(true)
  await page.goto(url.href + "?lang=en#/")
  await page.getByRole("combobox", { name: "Website language", exact: true }).selectOption("zh-CN")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await page.getByRole("navigation", { name: "主导航" }).getByRole("link", { name: "案例" }).click()
  await expect(page.getByRole("heading", { name: "案例", level: 1 })).toBeVisible()
  await page.getByRole("main").locator('a[href="#/cases/linear"]').click()
  await expect(page.getByRole("combobox", { name: "网站语言", exact: true })).toHaveValue("zh-CN")
  await page.getByRole("combobox", { name: "网站语言", exact: true }).selectOption("en")
  await expect(page.getByRole("button", { name: "New issue", exact: true })).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  expect(external).toEqual([])
})
