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

for (const theme of ["light", "dark"]) {
  test(`keeps full title lines and round skip turns after resizing in ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" })
    await page.goto("/#/components/AgentNetwork")
    if (theme === "dark") await page.getByRole("button", { name: "Switch to dark theme" }).click()
    const network = page.locator(".limo-agent-network")
    const names = network.locator(".limo-agent-network-name")
    const svg = network.locator(".limo-agent-network-connections")
    await expect(names).toHaveCount(3)
    await names.evaluateAll(([first, second]) => {
      first.textContent = "Typography quality and deployment planning ".repeat(5)
      second.textContent = "跨团队证据审核与发布计划".repeat(10)
    })
    await page.evaluate(() => document.fonts.ready)
    const root = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
    for (const width of [22 * root - 1, 22 * root, 320, 352, 960, 364, 224]) {
      await network.evaluate((el, px) => (el.style.width = px + "px"), width)
      await expect(network).toHaveCSS("width", width + "px")
      const desktop = width >= 22 * root
      await expect(svg).toBeVisible({ visible: desktop })
      const overflow = await names.evaluateAll((labels) =>
        labels.map((el) => el.scrollHeight - el.clientHeight),
      )
      expect.soft(Math.max(...overflow), `vertical overflow at ${width}`).toBeLessThanOrEqual(0)
      if (!desktop) {
        expect(await names.first().evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
        continue
      }
      await expect(names.first()).toHaveCSS("text-overflow", "ellipsis")
      expect(await names.first().evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
      await expect
        .configure({ soft: true })
        .poll(
          () =>
            svg.evaluate((el: SVGSVGElement) => {
              const matrix = el.getScreenCTM()!
              const box = el.getBoundingClientRect()
              const view = el.viewBox.baseVal
              return Math.max(
                Math.abs(matrix.a - 1),
                Math.abs(matrix.d - 1),
                Math.abs(view.width - box.width),
                Math.abs(view.height - box.height),
              )
            }),
          { timeout: 1000 },
        )
        .toBeLessThan(0.001)
      const geometry = await network.evaluate((el) => {
        const path = el.querySelectorAll("svg > path")[1] as SVGPathElement
        const [lead, middle, last] = Array.from(el.querySelectorAll("button"), (b) =>
          b.getBoundingClientRect(),
        )
        const length = path.getTotalLength()
        const at = (s: number) => path.getPointAtLength(s).matrixTransform(path.getScreenCTM()!)
        const turns = []
        for (let s = 4; s < length - 4; s += 2) {
          const a = at(s - 4),
            b = at(s),
            c = at(s + 4)
          turns.push(Math.hypot(a.x + c.x - 2 * b.x, a.y + c.y - 2 * b.y))
        }
        return {
          start: at(0).y - lead.bottom,
          end: last.top - at(length).y,
          clearance: at(length / 2).x - middle.right,
          bend: Math.max(...turns),
        }
      })
      expect.soft(geometry.clearance).toBeGreaterThan(4)
      for (const gap of [geometry.start, geometry.end]) {
        expect.soft(gap).toBeGreaterThanOrEqual(0)
        expect.soft(gap).toBeLessThan(4)
      }
      // At 4px intervals a circular turn of radius 10px deviates by about 1.58px.
      expect.soft(geometry.bend).toBeLessThan(1.7)
    }
  })
}

test("keeps skip connectors anchored while a narrower layout awaits measurement", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#/components/AgentNetwork")
  const network = page.locator(".limo-agent-network")
  const svg = network.locator(".limo-agent-network-connections")
  await network.evaluate((el) => (el.style.width = "960px"))
  await expect.poll(() => svg.evaluate((el: SVGSVGElement) => el.viewBox.baseVal.width)).toBeGreaterThan(900)

  const gaps = await network.evaluate((el) => {
    // Measure in the resize frame, before ResizeObserver can update the viewBox.
    el.style.width = "364px"
    const [lead, , last] = Array.from(el.querySelectorAll("button"), (b) => b.getBoundingClientRect())
    const skip = el.querySelectorAll("svg > path")[1] as SVGPathElement
    const at = (s: number) => skip.getPointAtLength(s).matrixTransform(skip.getScreenCTM()!)
    return [at(0).y - lead.bottom, last.top - at(skip.getTotalLength()).y]
  })
  for (const gap of gaps) {
    expect(gap).toBeGreaterThanOrEqual(0)
    expect(gap).toBeLessThan(4)
  }
})

for (const dir of ["ltr", "rtl"]) {
  test(`keeps the focused card in view when the stacked list becomes a wide grid in ${dir}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: dir === "ltr" ? "no-preference" : "reduce" })
    await page.goto("/#/components/AgentNetwork")
    const network = page.locator(".limo-agent-network")
    const viewport = network.locator(".limo-agent-network-viewport")
    const buttons = network.locator("button")
    // Recreate the outer columns of a four-column stage using the gallery's existing cards.
    await network.evaluate((el, direction) => {
      el.setAttribute("dir", direction)
      el.style.width = "224px"
      const map = el.querySelector<HTMLElement>(".limo-agent-network-map")!
      map.style.setProperty("--agent-columns", "4")
      const gridWidth = 4 * 156 + 2 * 28
      map.style.setProperty("--agent-min-columns", String(gridWidth / 156))
      map.style.setProperty("--agent-rail-ratio", String(28 / gridWidth))
      const cards = map.querySelectorAll<HTMLElement>("li")
      cards[0].style.setProperty("--agent-grid-column", "1")
      cards[1].style.setProperty("--agent-grid-column", "7")
    }, dir)
    const target = buttons.nth(dir === "ltr" ? 1 : 0)
    await buttons.first().focus()
    if (dir === "ltr") await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await expect(target).toHaveAttribute("aria-pressed", "true")
    await network.evaluate((el) => (el.style.width = "364px"))
    await expect.poll(() => viewport.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeGreaterThan(0)
    await expect
      .poll(() =>
        target.evaluate((button) => {
          const box = button.getBoundingClientRect()
          const clip = button.closest(".limo-agent-network-viewport")!.getBoundingClientRect()
          return Math.min(box.left - clip.left, clip.right - box.right)
        }),
      )
      .toBeGreaterThanOrEqual(4)
    await expect(target).toBeFocused()
    await expect(target).toHaveCSS("outline-width", "2px")
    await expect(target).toHaveAttribute("aria-pressed", "true")
  })
}
