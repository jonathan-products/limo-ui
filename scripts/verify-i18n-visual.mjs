// Run against the built site's local Vite preview; never fetch external resources.
import { chromium } from "playwright"
import { createHash } from "node:crypto"
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { resolve, join } from "node:path"
import { execFileSync } from "node:child_process"

const base = new URL(process.env.LIMO_PREVIEW_URL ?? "http://127.0.0.1:4173/")
if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Use a local preview")
const folder = resolve(process.env.LIMO_VISUAL_OUTPUT ?? "/tmp/limo-i18n-proof")
mkdirSync(folder, { recursive: true })
const mode = process.argv[2] ?? "all"
if (!["all", "site", "examples"].includes(mode)) throw new Error("Expected all, site or examples")
const sha = (file) => createHash("sha256").update(readFileSync(file)).digest("hex")
const inventory = JSON.parse(readFileSync("docs/i18n-migration.json", "utf8"))
const ids = [...inventory.migrationCandidates, ...inventory.fullyLocalizedExamples].map(({ id }) => id)
const siteRoutes = [
  ["home", "#/"],
  ["installation", "#/docs/installation"],
  ["cases", "#/cases"],
  ["linear", "#/cases/linear"],
  ["tide", "#/cases/tide"],
  ["stack-ai", "#/cases/stack-ai"],
  ["chatgpt", "#/cases/chatgpt"],
  ["perplexity", "#/cases/perplexity"],
  ["v0", "#/cases/v0"],
  ["codex", "#/cases/codex"],
  ["multica", "#/cases/multica"],
  ["orca", "#/cases/orca"],
  ["langfuse", "#/cases/langfuse"],
  ["opencode", "#/cases/opencode"],
  ["cursor", "#/cases/cursor"],
  ["n8n", "#/cases/n8n"],
  ["dify", "#/cases/dify"],
  ["openrouter", "#/cases/openrouter"],
  ["supabase", "#/cases/supabase"],
  ["sentry", "#/cases/sentry"],
  ["posthog", "#/cases/posthog"],
  ["airtable", "#/cases/airtable"],
  ["notion", "#/cases/notion"],
  ["slack", "#/cases/slack"],
  ["calendly", "#/cases/calendly"],
  ["figma", "#/cases/figma"],
  ["gamma", "#/cases/gamma"],
  ["elevenlabs", "#/cases/elevenlabs"],
  ["granola", "#/cases/granola"],
  ["raycast", "#/cases/raycast"],
]
const rows = []
const browser = await chromium.launch({ headless: true })
async function context(locale, width) {
  const ctx = await browser.newContext({
    viewport: { width, height: 920 },
    locale,
    reducedMotion: "reduce",
    colorScheme: "light",
  })
  await ctx.route("**/*", (route) => {
    const url = route.request().url()
    return url.startsWith(base.origin + "/") || /^(data|blob):/.test(url) ? route.continue() : route.abort()
  })
  return ctx
}
function pageUrl(locale, route) {
  const url = new URL(base)
  url.searchParams.set("lang", locale)
  url.hash = route.slice(1)
  return url.href
}
async function capture(page, locator, id, details, errors) {
  const file = join(folder, id + ".png")
  const rect = await locator.boundingBox()
  const body = await locator.innerText()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  if (details.kind === "site") await page.screenshot({ path: file, animations: "disabled", timeout: 10000 })
  else await locator.screenshot({ path: file, animations: "disabled", timeout: 10000 })
  rows.push({
    ...details,
    rect,
    body: body.slice(0, 1500),
    overflow,
    errors: [...errors],
    file: id + ".png",
    sha256: sha(file),
  })
}
try {
  for (const locale of ["en", "zh-CN"]) {
    if (mode !== "examples") {
      for (const width of [320, 390, 768, 1024, 1440]) {
        const ctx = await context(locale, width)
        try {
          const page = await ctx.newPage()
          let errors = []
          page.on("pageerror", (error) => errors.push(String(error)))
          for (const [id, route] of siteRoutes) {
            errors = []
            await page.goto(pageUrl(locale, route))
            await page.locator(`html[lang="${locale}"]`).waitFor()
            const language = page.locator(".site-language select")
            await language.waitFor()
            if (!["home", "installation", "cases"].includes(id))
              await page.locator(".case-workspace main > :not(.case-message)").first().waitFor()
            if (id === "cases") await page.locator("#launch-linear").waitFor()
            await page.evaluate(() => document.fonts.ready)
            for (const theme of ["light", "dark"]) {
              if ((await page.locator("html").getAttribute("data-limo-theme")) !== theme) {
                await page
                  .getByRole("button", {
                    name:
                      locale === "en"
                        ? "Switch to " + theme + " theme"
                        : theme === "dark"
                          ? "切换至深色主题"
                          : "切换至浅色主题",
                  })
                  .first()
                  .click()
              }
              const control = await language.boundingBox()
              if (!control || control.x < 0 || control.x + control.width > width + 1)
                errors.push("Language control outside viewport")
              await capture(
                page,
                page.locator("body"),
                `${locale}-${width}-${id}-${theme}`,
                { kind: "site", locale, width, id, theme },
                errors,
              )
            }
          }
        } finally {
          await ctx.close()
        }
      }
    }
    if (mode !== "site") {
      const ctx = await context(locale, 390)
      try {
        const page = await ctx.newPage()
        let errors = []
        page.on("pageerror", (error) => errors.push(String(error)))
        await page.goto(pageUrl(locale, "#/components/" + ids[0]))
        await page.locator(`html[lang="${locale}"]`).waitFor()
        for (const id of ids) {
          errors = []
          try {
            await page.evaluate((id) => {
              window.location.hash = "#/components/" + id
            }, id)
            const preview = page.locator(`.preview[data-component="${id}"]`)
            await preview.waitFor({ timeout: 5000 })
            await page.waitForTimeout(100)
            await capture(
              page,
              preview,
              `${locale}-${id}`,
              { kind: "example", locale, width: 390, id },
              errors,
            )
          } catch (error) {
            rows.push({ kind: "example", locale, width: 390, id, errors: [...errors, String(error)] })
          }
        }
      } finally {
        await ctx.close()
      }
    }
  }
} finally {
  await browser.close()
  const commit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()
  const tree = execFileSync("git", ["rev-parse", "HEAD^{tree}"], { encoding: "utf8" }).trim()
  const failed = rows.filter((row) => row.errors.length || row.overflow)
  writeFileSync(
    join(folder, "manifest.json"),
    JSON.stringify({ commit, tree, mode, rows, failed }, null, 2) + "\n",
  )
  console.log(`${rows.length} captures, ${failed.length} failures: ${folder}`)
  if (failed.length) process.exitCode = 1
}
