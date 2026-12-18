import { chromium } from "@playwright/test"
import { mkdir } from "node:fs/promises"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"

const entry = pathToFileURL(resolve("site-dist/Limo-UI.html")).href
await mkdir("docs/images", { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 920 },
    deviceScaleFactor: 1.5,
    reducedMotion: "reduce",
    offline: true,
  })
  await page.goto(entry)
  await page.getByRole("heading", { name: "Design playground" }).waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(Array.from(document.images, (image) => image.decode()))
  })
  for (const theme of ["light", "dark"]) {
    if (theme === "dark") {
      await page.getByRole("button", { name: "Switch to dark theme" }).click()
      await page.mouse.move(0, 0)
    }
    await page.locator(`html[data-limo-theme="${theme}"]`).waitFor()
    await page.screenshot({
      path: `docs/images/playground-${theme}.png`,
      fullPage: true,
      animations: "disabled",
    })
  }
} finally {
  await browser.close()
}
