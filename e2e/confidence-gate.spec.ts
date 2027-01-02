import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator } from "@playwright/test"

test("calibrates the confidence split across themes, widths and input modes", async ({ page }) => {
  await page.goto("/#/components/ConfidenceGate")
  const gate = page.locator(".limo-confidence-gate")
  const slider = gate.getByRole("slider", { name: "Confidence threshold" })
  await expect(slider).toHaveValue("0.75")
  await expect(gate.getByText("Auto-run").first()).toBeVisible()
  await slider.focus()
  await expect(slider).toBeFocused()
  await expect(gate.locator(".limo-confidence-plot")).toHaveCSS("outline-style", "solid")
  await slider.press("Shift+ArrowLeft")
  await expect(slider).toHaveValue("0.7")
  await gate.getByRole("button", { name: "Strict" }).click()
  await expect(slider).toHaveValue("0.9")
  await gate.getByRole("button", { name: /Change plan/ }).click()
  await expect(gate.getByRole("status", { name: "Selected decision" })).toContainText("Change plan")
  await page.getByRole("button", { name: "Empty" }).click()
  await expect(gate.getByRole("heading", { name: "No scored decisions" })).toBeVisible()
  await page.getByRole("button", { name: "Disabled" }).click()
  await expect(slider).toBeDisabled()
  await page.getByRole("button", { name: "Ready" }).click()
  await expect(slider).toBeEnabled()

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: width === 390 ? "reduce" : "no-preference" })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (width === 390) {
      await expect(gate.locator(".limo-confidence-handle")).toHaveCSS("transition-duration", "0s")
    }
  }

  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  const { violations } = await new AxeBuilder({ page })
    .include(".limo-confidence-gate")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze()
  expect(violations.map(({ id }) => id)).toEqual([])
})

test("keeps calibration and focused marker details across English and Chinese", async ({ page }) => {
  await page.setViewportSize({ width: 364, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=en#/components/ConfidenceGate")
  const gate = page.locator(".limo-confidence-gate")
  const slider = gate.getByRole("slider", { name: "Confidence threshold" })
  await gate.getByRole("button", { name: "Strict" }).click()
  await expect(slider).toHaveValue("0.9")
  const first = gate.getByRole("button", { name: /Password reset/ })
  await first.focus()
  await first.press("Tab")
  await expect(gate.getByRole("button", { name: /Track shipment/ })).toBeFocused()
  await expect(gate.getByRole("status", { name: "Selected decision" })).toContainText("Track shipment")
  await gate.getByRole("button", { name: /Track shipment/ }).press("Enter")

  await page.getByRole("combobox", { name: "Website language" }).selectOption("zh-CN")
  await expect(gate.getByRole("slider", { name: "置信度阈值" })).toHaveValue("0.9")
  await expect(gate.getByRole("slider", { name: "置信度阈值" })).toHaveAttribute(
    "aria-valuetext", /自动运行 2 项.*人工复核 12 项/,
  )
  await expect(gate.getByRole("status", { name: "所选判定" })).toContainText("查询物流")
  await expect(gate.getByRole("button", { name: "严格" })).toHaveAttribute("aria-pressed", "true")
  await page.getByRole("radio", { name: "字段提取" }).click()
  await expect(gate.getByRole("heading", { name: "字段提取分流" })).toBeVisible()
  await expect(gate.locator("dt").filter({ hasText: /^拒绝$/ })).toBeVisible()
  await page.getByRole("button", { name: "错误", exact: true }).click()
  await expect(gate.getByRole("alert")).toContainText("无法刷新最新判定。")
  await gate.getByRole("button", { name: "重试" }).click()
  await expect(gate.getByRole("alert")).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(364)
})

function boxesOverlap(a: { left: number; right: number; top: number; bottom: number }, b: typeof a, gap = 0) {
  return a.left < b.right - gap && a.right > b.left + gap && a.top < b.bottom - gap && a.bottom > b.top + gap
}

async function measureGateLayout(gate: Locator) {
  return gate.evaluate((element) => {
    const layout = element.querySelector(".limo-confidence-layout")
    const zones = element.querySelector(".limo-confidence-zones")
    const plot = element.querySelector(".limo-confidence-plot")
    const legend = element.querySelector(".limo-confidence-legend")
    if (!layout || !zones || !plot || !legend) {
      throw new Error("ConfidenceGate layout, zones, plot or legend is missing")
    }
    const zoneBox = zones.getBoundingClientRect()
    const plotBox = plot.getBoundingClientRect()
    const legendBox = legend.getBoundingClientRect()
    const style = getComputedStyle(plot)
    const ring = (parseFloat(style.outlineWidth) || 0) + (parseFloat(style.outlineOffset) || 0)
    const labels = [...zones.querySelectorAll(":scope > span")].map((span) => {
      const box = span.getBoundingClientRect()
      return { text: span.textContent ?? "", left: box.left, right: box.right, top: box.top, bottom: box.bottom }
    })
    return {
      layoutClass: layout.className,
      layoutGap: getComputedStyle(layout).rowGap || getComputedStyle(layout).gap,
      zoneWrap: getComputedStyle(zones).flexWrap,
      gapAbove: plotBox.top - zoneBox.bottom,
      gapBelow: legendBox.top - plotBox.bottom,
      ring,
      plot: { left: plotBox.left, right: plotBox.right, top: plotBox.top, bottom: plotBox.bottom },
      labels,
    }
  })
}

test("keeps AdaptiveHeight stack spacing, focus-ring clearance and 390px zone labels", async ({ page }) => {
  await page.goto("/?lang=en#/components/ConfidenceGate")
  const gate = page.locator(".limo-confidence-gate")
  const slider = gate.getByRole("slider", { name: "Confidence threshold" })
  const preview = page.locator(".detail-stage > .preview")
  await expect(preview).toHaveCSS("width", "382px")
  await slider.focus()
  await expect(gate.locator(".limo-confidence-plot")).toHaveCSS("outline-style", "solid")

  const desktop = await measureGateLayout(gate)
  expect(desktop.layoutClass).toContain("limo-confidence-layout")
  expect(desktop.layoutGap).toBe("12px")
  expect(desktop.gapAbove).toBeGreaterThanOrEqual(8)
  expect(desktop.gapBelow).toBeGreaterThanOrEqual(8)
  expect(desktop.ring).toBe(4)
  expect(desktop.gapAbove).toBeGreaterThanOrEqual(desktop.ring)
  expect(desktop.gapBelow).toBeGreaterThanOrEqual(desktop.ring)

  await page.getByRole("radio", { name: "Extraction" }).click()
  await expect(gate.getByRole("heading", { name: "Field extraction" })).toBeVisible()
  await page.setViewportSize({ width: 390, height: 900 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(gate.locator(".limo-confidence-handle")).toHaveCSS("transition-duration", "0s")
  await expect(gate.locator(".limo-confidence-bands > span").first()).toHaveCSS("transition-duration", "0s")

  for (const value of ["0", "0.5", "0.75", "1"]) {
    await slider.focus()
    if (value === "0") await slider.press("Home")
    else if (value === "1") await slider.press("End")
    else await slider.fill(value)
    await expect(slider).toHaveValue(value)
    const layout = await measureGateLayout(gate)
    expect(layout.zoneWrap, `threshold ${value}`).toBe("wrap")
    expect(layout.labels).toHaveLength(3)
    expect(layout.gapAbove, `threshold ${value} gap above plot`).toBeGreaterThanOrEqual(layout.ring)
    expect(layout.gapBelow, `threshold ${value} gap below plot`).toBeGreaterThanOrEqual(layout.ring)
    for (let index = 0; index < layout.labels.length; index += 1) {
      for (let other = index + 1; other < layout.labels.length; other += 1) {
        expect(
          boxesOverlap(layout.labels[index], layout.labels[other], 4),
          `${layout.labels[index].text} collides with ${layout.labels[other].text} at ${value}`,
        ).toBe(false)
      }
    }
  }

  await page.getByRole("radio", { name: "Support" }).click()
  await slider.focus()
  const twoZone = await measureGateLayout(gate)
  expect(twoZone.labels.map(({ text }) => text)).toEqual(["Human review", "Auto-run"])
  expect(boxesOverlap(twoZone.labels[0], twoZone.labels[1], 4)).toBe(false)
})

test("plots markers and the auto-run boundary on the same scale", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/?lang=en#/components/ConfidenceGate")
  const gate = page.locator(".limo-confidence-gate")
  await gate.getByRole("button", { name: "Strict" }).click()
  const marker = gate.getByRole("button", { name: /Track shipment/ })
  await expect(marker).toHaveAttribute("data-zone", "auto")

  for (const width of [224, 320, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    for (const direction of ["ltr", "rtl", "css-rtl"] as const) {
      await gate.evaluate((element, value) => {
        element.setAttribute("dir", value === "css-rtl" ? "ltr" : value)
        element.style.direction = value === "css-rtl" ? "rtl" : ""
      }, direction)
      const position = await gate.evaluate((element, value) => {
        function box(selector: string) {
          return element.querySelector(selector)!.getBoundingClientRect()
        }

        const mark = box('button[aria-label^="Track shipment,"]')
        const handle = box(".limo-confidence-handle")
        const auto = box('.limo-confidence-bands [data-zone="auto"]')
        return {
          marker: mark.x + mark.width / 2,
          handle: handle.x + handle.width / 2,
          auto: value === "ltr" ? auto.left : auto.right,
          scaleWidth: box(".limo-confidence-bands").width,
        }
      }, direction)
      expect(Math.abs(position.handle - position.auto)).toBeLessThanOrEqual(1)
      const insideAuto = direction === "ltr" ? position.marker - position.handle : position.handle - position.marker
      expect(insideAuto).toBeGreaterThan(0)
      expect(Math.abs(insideAuto - 0.01 * position.scaleWidth)).toBeLessThanOrEqual(1)
    }
  }
})
