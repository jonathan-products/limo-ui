import { test, expect, type Page } from "@playwright/test"
const b = (p: Page, name: string | RegExp) =>
  p.getByRole("button", { name, exact: typeof name === "string" })
async function enter(p: Page) {
  await p.route("https://**", (r) => r.abort())
  await p.goto("/?lang=en#/cases")
  await p.getByRole("link", { name: "PostHog", exact: true }).click()
  await expect(p.locator(".it-app")).toBeVisible()
}
const pick = async (p: Page, key: string, value: string) => {
  await p.getByRole("combobox", { name: key }).click()
  await p.getByRole("option", { name: value, exact: true }).click()
}
test("drills into lost creators and recovers from an empty segment", async ({ page: p }) => {
  await enter(p)
  await expect(p.locator(".it-metrics")).toContainText("42.2%")
  const open = b(p, /Dropped off/)
  await expect(open).toContainText("239")
  await open.press("Enter")
  await expect(p.locator(".it-explorer")).toBeVisible()
  await p.getByLabel("Search creator ID").fill("<sample>")
  await expect(p.locator(".it-explorer")).toContainText("No matching creator ID")
  await b(p, "Clear search").click()
  await p.keyboard.press("Escape")
  await expect(open).toBeFocused()
  await pick(p, "Device", "Mobile")
  await pick(p, "Plan", "Studio")
  await expect(p.locator(".it-empty")).toContainText("No creators match")
  await p.locator(".it-empty button").click()
  await expect(p.locator(".it-metrics")).toContainText("1,047")
})
test("keeps the same cohort selected after a language change", async ({ page: p }) => {
  await enter(p)
  await b(p, "Retention").click()
  await expect(p.locator(".it-ret")).toContainText("48.1%")
  await p.locator(".it-ret-weeks button").nth(1).click()
  await p.locator(".case-toolbar .site-language select").selectOption("zh-CN")
  await expect(p.locator(".it-ret-weeks button").nth(1)).toHaveAttribute("aria-pressed", "true")
})
