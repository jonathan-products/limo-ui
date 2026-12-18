import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"

test("inspects handoffs by keyboard at 320 px and shows directed connections at desktop width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 850 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/AgentNetwork")
  const network = page.getByRole("region", { name: "Release readiness agents" })
  const nodes = network.getByRole("list", { name: "Agents" })
  const lead = nodes.getByRole("button", { name: "Release lead Running" })
  const evidence = nodes.getByRole("button", { name: "Evidence review Complete" })
  const connections = network.locator(".limo-agent-network-connections")
  await expect(connections).toBeHidden()
  await lead.focus()
  await page.keyboard.press("Tab")
  await expect(evidence).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(evidence).toHaveAttribute("aria-pressed", "true")
  const details = network.getByRole("region", { name: "Agent details" })
  await expect(details.getByRole("list", { name: "Incoming handoffs" })).toContainText("From Release lead")
  await expect(details.getByRole("list", { name: "Outgoing handoffs" })).toContainText(
    "Send evidence summary",
  )
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)

  const { violations } = await new AxeBuilder({ page })
    .include(".limo-agent-network")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id, nodes }) => [id, nodes.map(({ html }) => html)])).toEqual([])

  await page.setViewportSize({ width: 1080, height: 850 })
  await expect(connections).toBeVisible()
  await expect(connections.locator("path[marker-end]")).toHaveCount(3)
  await expect(connections.locator("path[data-active]")).toHaveCount(2)
  await expect(connections.locator("path").first()).toHaveCSS("transition-duration", "0s")
  const skipRail = await connections
    .locator("path")
    .nth(1)
    .evaluate((element) => {
      const path = element as SVGPathElement
      const width = path.ownerSVGElement!.viewBox.baseVal.width
      return path.getPointAtLength(path.getTotalLength() / 2).x / width
    })
  expect(skipRail).toBeGreaterThan(0.85)
  const leadBox = await lead.boundingBox()
  const evidenceBox = await evidence.boundingBox()
  expect(evidenceBox?.y).toBeGreaterThan(leadBox?.y ?? 0)
})
