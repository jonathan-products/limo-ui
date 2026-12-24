import { expect, test } from "@playwright/test"

for (const width of [320, 390]) {
  test(`Northstar compares dense bars with a continuous separator and a matching key at ${width}px`, async ({
    page,
  }) => {
    await page.route("https://api.github.com/**", (route) =>
      route.fulfill({ json: { stargazers_count: 0 } }),
    )
    await page.setViewportSize({ width, height: width === 320 ? 740 : 844 })
    await page.goto("/#/cases/v0")
    const tab = (name: string) => page.getByRole("radio", { name, exact: true })
    const button = (name: string) => page.getByRole("button", { name, exact: true })
    await button("Switch to dark theme").click()
    await tab("Chat").click()
    await button("Violet bars").click()
    await expect(page.getByRole("region", { name: "Live preview v3" })).toBeVisible()
    const plot = page.locator(".ns-plot")
    await expect(plot.locator("rect")).toHaveCount(30)
    const separator = plot.locator(".ns-prior-halo")
    const series = plot.locator(".ns-prior")
    const key = button("Previous period")
    const slider = page.getByRole("slider")
    // Separate the dashed trace from bars along its full length, including the gaps.
    expect(await separator.evaluate((el) => getComputedStyle(el).strokeDasharray)).toBe("none")
    expect(await separator.getAttribute("d")).toBe(await series.getAttribute("d"))
    for (const theme of ["dark", "light"]) {
      if (theme === "light") await button("Switch to light theme").click()
      const stroke = await series.evaluate((el) => {
        const s = getComputedStyle(el)
        return { color: s.stroke, dash: s.strokeDasharray }
      })
      expect(stroke.dash).not.toBe("none")
      await expect(key.locator("path")).toHaveCSS("stroke", stroke.color)
      await expect(key.locator("path")).toHaveCSS("stroke-dasharray", stroke.dash)
      await expect(slider).toHaveAttribute("aria-valuetext", /compared to/)
      await key.press("Enter")
      await expect(plot.locator(".ns-prior, .ns-prior-halo")).toHaveCount(0)
      await expect(slider).not.toHaveAttribute("aria-valuetext", /compared to/)
      await key.press("Enter")
      await expect(key).toBeFocused()
    }
  })
}
