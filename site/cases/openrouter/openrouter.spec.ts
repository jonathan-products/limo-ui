import { expect, test, type Page } from "@playwright/test"
const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true })
async function enter(p: Page) {
  await p.route("https://**", (route) => route.abort())
  await p.goto("/?lang=en#/cases")
  await p.getByRole("link", { name: "OpenRouter", exact: true }).click()
  await expect(p.locator(".br-app")).toBeVisible()
}
test("limits a provider, bills the fallback and reopens the exact receipt in Chinese", async ({
  page: p,
}) => {
  await enter(p)
  await button(p, "Run simulation").press("Enter")
  await expect(button(p, "Stop")).toBeFocused()
  await p.locator(".case-toolbar .site-language select").selectOption("zh-CN")
  await expect(p.locator(".br-result")).toContainText("已通过备用模型完成")
  await expect(p.locator(".br-result .br-quote")).toContainText("$0.003")
  await button(p, "查看记录").click()
  await expect(p.locator(".br-log-panel")).toContainText("#014")
  await expect(p.locator(".br-log-panel")).toContainText("429")
  await expect(p.locator(".br-wallet")).toContainText("$0.16248")
})
test("inspects the price by keyboard, filters by capabilities and recovers", async ({ page: p }) => {
  await enter(p)
  const trigger = button(p, "Model details Swift Mini")
  await trigger.press("Enter")
  await expect(p.getByRole("dialog")).toContainText("$0.003")
  await p.keyboard.press("Escape")
  await expect(trigger).toBeFocused()
  await button(p, "Vision").click()
  await button(p, "Reasoning").click()
  await expect(p.locator(".br-empty")).toContainText("No matching models")
  await button(p, "Clear filters").click()
  await expect(p.locator(".br-list li")).toHaveCount(6)
  await button(p, "Add Orbit R1").click()
  await button(p, "Move up Orbit R1").click()
  await expect(p.locator(".br-chain li").nth(2)).toContainText("Orbit R1")
})
