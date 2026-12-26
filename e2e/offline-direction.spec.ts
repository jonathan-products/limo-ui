import { copyFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { expect, test } from "@playwright/test"

test("built CSS follows nested direction changes independently of the website language", async ({
  page,
  context,
  browserName,
}, info) => {
  const file = info.outputPath("Limo-UI.html")
  copyFileSync("site-dist/Limo-UI.html", file)
  // WebKit's offline switch also blocks the local file navigation itself.
  if (browserName === "webkit") {
    await context.route(/^https?:/, (route) => route.abort("internetdisconnected"))
  } else {
    await context.setOffline(true)
  }
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(pathToFileURL(file).href + "?lang=en#/components/NavigationStack")
  const stack = page.getByRole("region", { name: "Settings" })
  const sounds = stack.getByRole("switch", { name: "Play sounds" })
  await expect(sounds).toBeChecked()
  const position = () =>
    sounds.evaluate((node) => {
      const track = node.getBoundingClientRect()
      const thumb = node.querySelector(".limo-switch-thumb")!.getBoundingClientRect()
      return Math.sign(thumb.left + thumb.right - track.left - track.right)
    })
  expect(await position()).toBe(1)
  await page.locator(".detail-stage").evaluate((el) => el.setAttribute("dir", "rtl"))
  expect(await position()).toBe(-1)
  await stack.getByRole("button", { name: /^Notifications/ }).click()
  const arrow = stack.getByRole("button", { name: "Back to Settings" }).locator("svg")
  const direction = () => arrow.evaluate((icon) => new DOMMatrix(getComputedStyle(icon).transform).m11)
  expect(await direction()).toBe(-1)
  await stack.evaluate((el) => el.setAttribute("dir", "ltr"))
  expect(await direction()).toBe(1)
  await page.keyboard.press("Escape")
  await expect(sounds).toBeChecked()
  expect(await position()).toBe(1)
})
