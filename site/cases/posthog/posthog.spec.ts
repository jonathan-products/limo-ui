import AxeBuilder from "@axe-core/playwright"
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
  await p.locator(".it-empty button").press("Enter")
  await expect(p.getByRole("combobox", { name: "Device" })).toBeFocused()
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
async function save(p: Page, name: string) {
  await b(p, "Save view").click()
  await p.getByLabel("View name").fill(name)
  await b(p, "Save").click()
  await expect(p.getByRole("dialog")).toBeHidden()
}
test("keeps a deleted comparison isolated from a new view with the same name", async ({ page: p }) => {
  await enter(p)
  await pick(p, "Device", "Mobile")
  await save(p, "Mix")
  await b(p, "Compare Mix").click()
  await b(p, "Delete Mix").click()
  await b(p, "Delete").click()
  await expect(p.locator(".it-reference")).toContainText("Mobile")
  await pick(p, "Device", "Desktop")
  await save(p, "Mix")
  expect(await b(p, "Compare Mix").getAttribute("aria-pressed")).toBe("false")
  await b(p, "Compare Mix").click()
  await expect(p.locator(".it-reference")).toContainText("Desktop")
})
test("restores the saved chart type, breakdown and focus after deletion", async ({ page: p }) => {
  await enter(p)
  await pick(p, "Group by", "Device")
  await b(p, "Volume chart").click()
  await save(p, "Counts")
  await b(p, "Compare rates").click()
  await pick(p, "Group by", "Plan")
  await b(p, "Counts").click()
  expect.soft(await p.locator(".it-volume").count()).toBe(1)
  expect.soft(await p.getByRole("combobox", { name: "Group by" }).innerText()).toContain("Device")
  await b(p, "Delete Counts").press("Enter")
  await b(p, "Delete").press("Enter")
  await expect(p.locator(".it-nav button:focus")).toHaveCount(1, { timeout: 1200 })
})
test("marks events outside the conversion window in the drop-off roster", async ({ page: p }) => {
  await enter(p)
  await pick(p, "Conversion window", "1 day")
  await b(p, /4 · Episode published/).click()
  await b(p, /Dropped off/).click()
  await expect(p.locator(".it-explorer")).toBeVisible()
  expect(await p.locator(".it-explorer").innerText()).toContain("Window ends")
})
test("shows the complete plan value when filtering on a narrow screen", async ({ page: p }) => {
  await p.setViewportSize({ width: 320, height: 720 })
  await enter(p)
  const toggle = p.locator(".it-filter-toggle")
  if (await toggle.isVisible()) await toggle.click()
  const plan = p.getByRole("combobox", { name: "Plan" })
  expect(await plan.evaluate((e) => e.clientWidth)).toBeGreaterThan(96)
  await pick(p, "Plan", "Studio")
  await expect(plan).toContainText("Studio")
})
for (const zone of ["America/Los_Angeles", "Asia/Shanghai"]) {
  test.describe(zone, () => {
    test.use({ timezoneId: zone })
    test("applies the selected calendar days, cancels a draft and changes comparison", async ({
      page: p,
    }) => {
      await enter(p)
      await expect(p.locator(".it-reference")).toContainText(/Apr 6.*May 3, 2026/)
      const trigger = p.locator(".it-controls button").first()
      await trigger.click()
      const range = p.locator(".limo-date-range-trigger")
      await range.click()
      await b(p, /May 10, 2026/).click()
      await expect(b(p, "Apply")).toBeDisabled()
      await p.keyboard.press("Escape")
      await expect(range).toBeFocused()
      await expect(range).toContainText(/May 4.*31, 2026/)
      await range.click()
      await b(p, /May 10, 2026/).click()
      await b(p, /May 16, 2026/).click()
      await b(p, "Apply").click()
      await pick(p, "Compare with", "Previous year")
      await b(p, "Apply changes").click()
      await expect(trigger).toContainText(/May 10.*16, 2026/)
      await expect(p.locator(".it-reference")).toContainText(/May 10.*16, 2025/)
      await trigger.click()
      await b(p, "April").click()
      await b(p, "Cancel").click()
      await expect(trigger).toContainText(/May 10.*16, 2026/)
      await b(p, "End comparison").click()
      await expect(p.locator(".it-marker")).toHaveCount(0)
    })
  })
}
test("pins a retained week, revisits its creators and opens source with the view intact", async ({
  page: p,
}) => {
  await enter(p)
  await b(p, "Retention").click()
  const weeks = p.locator(".it-ret-weeks button")
  await weeks.last().click()
  await expect(p.locator(".it-ret-breakdown")).toContainText("Observation incomplete")
  await weeks.nth(1).click()
  await save(p, "Week two")
  await weeks.first().click()
  await b(p, "Week two").click()
  await expect(weeks.nth(1)).toHaveAttribute("aria-pressed", "true")
  const row = p.locator(".it-ret-matrix td[tabindex]").first()
  await row.focus()
  await expect(p.locator(".it-ret-data")).toContainText("47.1%")
  await b(p, /^Returned/).press("Enter")
  await expect(p.locator(".it-pager")).toContainText("121")
  await p.keyboard.press("Escape")
  await expect(b(p, /^Returned/)).toBeFocused()
  await b(p, "Source").click()
  await p.getByLabel("Source file").selectOption({ label: "engine.ts" })
  await expect(p.locator(".case-editor")).toContainText("function analyze")
  await expect(p.locator(".case-references a").first()).toHaveAttribute("target", "_blank")
  await p.keyboard.press("Escape")
  await expect(row).toBeInViewport()
})
test("exposes accessible labels on the light funnel and dark retention cards", async ({ page }) => {
  await enter(page)
  for (const pane of ["activation", "retention"]) {
    if (pane === "retention") {
      await page.locator(".case-toolbar button.micro").click()
      await b(page, "Retention").click()
    }
    const result = await new AxeBuilder({ page })
      .include(".it-app")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze()
    expect
      .soft(result.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])]))
      .toEqual([])
  }
})
test("surfaces the biggest loss from the current window, with the exact roster", async ({ page: p }) => {
  await enter(p)
  const leak = p.locator(".it-loss")
  expect(await leak.count()).toBe(1)
  await expect(leak).toContainText("239")
  await expect(leak).toContainText("Audio uploaded")
  await pick(p, "Conversion window", "1 day")
  const amounts = await p.locator(".it-bar-data").allTextContents()
  const counts = amounts.map((value) => Number(value.split("%").at(-1)?.replace(",", "").trim()))
  const loss = Math.max(...counts.slice(1).map((n, index) => counts[index] - n))
  await expect(leak).toContainText(String(loss))
  await leak.click()
  await expect(p.locator(".it-pager")).toContainText("/ " + loss)
})
test.describe("handset", () => {
  test.use({
    hasTouch: true,
    viewport: { width: 320, height: 720 },
    contextOptions: { reducedMotion: "reduce" },
  })
  test("uses a saved segment by touch, changes language and follows a cohort to its events", async ({
    page: p,
  }) => {
    await enter(p)
    await b(p, "Open navigation").tap()
    await b(p, "Mobile creators").tap()
    await expect(p.locator(".it-metrics")).toContainText("317")
    await p.locator(".case-toolbar .site-language select").selectOption("zh-CN")
    await p.locator(".it-filter-toggle").tap()
    await expect(p.getByRole("combobox", { name: "设备" })).toHaveText("移动端")
    await p.locator(".it-reset").tap()
    await p.locator(".it-filter-toggle").tap()
    await b(p, "留存分析").tap()
    await p.locator(".it-ret-matrix td[tabindex]").first().tap()
    await expect(p.locator(".it-ret-data")).toContainText("47.1%")
    await b(p, /^已回访/).tap()
    await expect(p.locator(".it-explorer")).toContainText("事件记录")
    await b(p, "关闭").tap()
    await expect(b(p, /^已回访/)).toBeInViewport()
  })
})
test("fits bilingual frames and a long comparison name at five viewport sizes", async ({ page: p }) => {
  await enter(p)
  const title = "Editorial board / " + "x".repeat(40)
  await save(p, title)
  await b(p, "Compare " + title).click()
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [768, 1024],
    [390, 844],
    [320, 720],
  ]) {
    await p.setViewportSize({ width, height })
    for (const locale of ["zh-CN", "en"]) {
      await p.locator(".case-toolbar .site-language select").selectOption(locale)
      await p.locator(".case-toolbar button.micro").click()
      const elements = p.locator(
        "main,.it-main,.it-scroll,.it-controls,.it-facets,.it-metrics,.it-tools,.it-caption,.it-bar-data,.it-chart,.it-column,.it-reference,.it-legend,.it-loss,.it-segments,.it-step",
      )
      const overflow = await elements.evaluateAll((els) =>
        els
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => [el.className, el.clientWidth, el.scrollWidth]),
      )
      expect.soft(overflow, locale + " " + width).toEqual([])
    }
  }
})
test("interrupts rate transitions and respects reduced motion", async ({ page: p }) => {
  await enter(p)
  const fill = p.locator(".it-fill").last()
  const start = await fill.evaluate((el) => el.clientHeight)
  const relative = p.getByRole("radio", { name: "Step by step" })
  await relative.click()
  await expect(relative).toBeChecked()
  await p.getByRole("radio", { name: "Overall", exact: true }).click()
  await expect.poll(() => fill.evaluate((el) => el.clientHeight)).toBe(start)
  await p.emulateMedia({ reducedMotion: "reduce", forcedColors: "active" })
  await relative.press("Space")
  await expect(relative).toBeChecked()
  expect(await fill.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe("0s")
  expect(await fill.evaluate((el) => el.clientHeight)).toBeGreaterThan(start)
})

test("ending comparison restores keyboard focus to the date range", async ({ page: p }) => {
  await enter(p)
  await b(p, "End comparison").press("Enter")
  await expect(p.locator(".it-reference")).toHaveCount(0)
  await expect(p.locator(".it-controls > button").first()).toBeFocused()
})

// Sample real CSS transitions inside the click task, before even a slow runner can miss a frame.
async function sampleReportControls(trigger: HTMLElement | SVGElement) {
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
  function paint(color: string) {
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
  }
  function luminance() {
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (value) => {
      const c = value / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
  }
  function measure(el: HTMLElement) {
    const bg: string[] = []
    for (let node: HTMLElement | null = el; node; node = node.parentElement)
      bg.unshift(getComputedStyle(node).backgroundColor)
    ctx.clearRect(0, 0, 1, 1)
    bg.forEach(paint)
    const background = luminance()
    const fg = getComputedStyle(el).color
    paint(fg)
    const text = luminance()
    return {
      label: el.textContent?.trim(),
      fg,
      bg: bg.filter((c) => c !== "rgba(0, 0, 0, 0)"),
      ratio: Math.max(background / text, text / background),
    }
  }
  if (!(trigger instanceof HTMLButtonElement)) throw new Error("Expected a report or theme button")
  trigger.click()
  await Promise.resolve()
  const app = document.querySelector(".case-workspace")!
  const labels = Array.from(
    app.querySelectorAll<HTMLElement>(
      ".case-toolbar .site-btn, .case-toolbar a span, .it-nav .it-link, .it-mobile-tabs button, .limo-select-value, .limo-button, .limo-segmented-label, .it-ret-weeks strong",
    ),
  ).filter((el) => el.offsetWidth && el.textContent?.trim())
  const effects = app
    .getAnimations({ subtree: true })
    .filter(
      (a) => a instanceof CSSTransition && ["background-color", "color"].includes(a.transitionProperty),
    )
  effects.forEach((a) => a.pause())
  const frames = [0, 0.25, 0.5, 0.75, 1].flatMap((f) => {
    effects.forEach((a) => (a.currentTime = Number(a.effect!.getTiming().duration) * f))
    return labels.map(measure)
  })
  effects.forEach((a) => a.finish())
  return frames
}

test("keeps navigation and filter text legible through both theme changes and a report switch", async ({
  page,
}) => {
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await enter(page)
    const links = page.locator(".it-nav .it-link:visible, .it-mobile-tabs button:visible")
    await expect(links).toHaveCount(2)
    if (width === 320) await page.locator(".it-filter-toggle").click()
    await expect(page.locator(".it-app .limo-select-value:visible")).toHaveCount(5)
    for (const action of ["dark", "light", "Retention", "dark", "light", "Activation"]) {
      const trigger =
        action === "dark" || action === "light"
          ? page.locator(".case-toolbar button.micro")
          : links.filter({ hasText: action })
      const samples = await trigger.evaluate(sampleReportControls)
      if (action === "Retention" || action === "Activation")
        await expect(trigger).toHaveAttribute("aria-pressed", "true")
      if ((await links.first().getAttribute("aria-pressed")) === "true") {
        expect(samples.map((row) => row.label)).toEqual(
          expect.arrayContaining([
            "Source",
            "All devices",
            "All channels",
            "All plans",
            "7 days",
            "Channel",
            "Overall",
            "May 4 – 31, 2026",
          ]),
        )
      }
      if (action === "light" || action === "dark")
        await expect(page.locator(".case-toolbar button.micro")).toHaveAccessibleName(
          action === "dark" ? "Switch to light theme" : "Switch to dark theme",
        )
      const worst = samples.reduce((a, b) => (a.ratio < b.ratio ? a : b))
      expect.soft(worst.ratio, JSON.stringify({ width, action, worst })).toBeGreaterThanOrEqual(4.5)
    }
  }
})
