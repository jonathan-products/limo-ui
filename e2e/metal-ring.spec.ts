import { expect, test } from "@playwright/test"

test("metal ring finishes stay decorative and leave wrapped controls usable", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" })
  await page.goto("/#/components/MetalRing")
  const send = page.getByRole("button", { name: "Send message" }).first()
  const ring = page.locator(".limo-metal-ring").first()
  const effect = ring.locator(".limo-metal-ring-effect")
  await expect(send).toBeVisible()
  await expect(effect).toHaveAttribute("aria-hidden", "true")
  await expect(ring.locator(".limo-metal-ring-glow")).toHaveAttribute("aria-hidden", "true")
  await expect(effect).toHaveCSS("pointer-events", "none")
  await expect(ring.locator(".limo-metal-ring-glow")).toHaveCSS("pointer-events", "none")
  await expect(ring).toHaveAttribute("data-finish", "silver")
  await expect(ring).toHaveAttribute("data-shape", "circle")
  expect(await effect.evaluate((element) => getComputedStyle(element, "::before").animationPlayState)).toBe(
    "running",
  )

  await page.getByRole("radio", { name: "Gold" }).click()
  await expect(ring).toHaveAttribute("data-finish", "gold")
  await page.getByRole("radio", { name: "Chromatic" }).click()
  await expect(ring).toHaveAttribute("data-finish", "chromatic")
  await expect(page.locator('.limo-metal-ring[data-shape="pill"]')).toHaveCount(2)
  await page.getByRole("radio", { name: "Pill" }).click()
  await expect(page.locator('.limo-metal-ring[data-shape="pill"]')).toHaveCount(3)
  await page.getByRole("radio", { name: "Circle" }).click()
  await expect(page.locator('.limo-metal-ring[data-shape="circle"]')).toHaveCount(2)
  await page.getByRole("radio", { name: "Rounded" }).click()
  await expect(page.locator('.limo-metal-ring[data-shape="rounded"]')).toHaveCount(2)

  const geometry = await send.boundingBox()
  await send.focus()
  await expect(send).toBeFocused()
  expect(await send.boundingBox()).toEqual(geometry)
  await expect(effect).toHaveCSS("z-index", "-1")
  await send.click()

  await page.getByRole("button", { name: "Pause sheen" }).click()
  await expect(ring).toHaveAttribute("data-paused", "true")
  expect(await effect.evaluate((element) => getComputedStyle(element, "::before").animationName)).toBe(
    "none",
  )
  await expect(page.locator("output")).toHaveText(/Paused/)

  await page.getByRole("button", { name: "Hide ring" }).click()
  await expect(effect).toHaveCSS("opacity", "0")
  await page.getByRole("button", { name: "Show ring" }).click()
  await expect(ring).toHaveAttribute("data-active", "true")
  await page.getByRole("button", { name: "Hide glow" }).click()
  await expect(ring).toHaveAttribute("data-glow", "false")
  await expect(ring.locator(".limo-metal-ring-glow")).toHaveCSS("opacity", "0")
  await page.getByRole("button", { name: "Show glow" }).click()
  await expect(ring).toHaveAttribute("data-glow", "true")

  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.getByRole("button", { name: "Resume sheen" }).click()
  expect(await effect.evaluate((element) => getComputedStyle(element, "::before").animationName)).toBe(
    "none",
  )
  await expect(effect).not.toHaveCSS("opacity", "0")
  await expect(page.locator("output")).toHaveText(/Paused/)

  await page.getByRole("radio", { name: "Chromatic" }).click()
  await page.getByRole("button", { name: "Switch to dark theme" }).click()
  await expect(ring).toHaveAttribute("data-finish", "chromatic")
  await expect(effect).not.toHaveCSS("opacity", "0")
  expect(await effect.evaluate((element) => getComputedStyle(element, "::before").animationName)).toBe(
    "none",
  )
})

test("metal ring demo keeps bilingual controls and wrapped names", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 })
  await page.goto("/#/components/MetalRing")
  await page.getByRole("combobox", { name: "Website language" }).selectOption("zh-CN")
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN")
  await expect(page.getByRole("button", { name: "发送消息" }).first()).toBeVisible()
  await expect(page.getByRole("button", { name: "继续使用专业版" })).toBeVisible()
  await expect(page.getByRole("radio", { name: "银色" })).toBeVisible()
  await expect(page.getByRole("radio", { name: "金色" })).toBeVisible()
  await expect(page.getByRole("radio", { name: "幻彩" })).toBeVisible()
  await page.getByRole("radio", { name: "金色" }).click()
  await expect(page.locator(".limo-metal-ring").first()).toHaveAttribute("data-finish", "gold")
  await page.getByRole("button", { name: "暂停光泽" }).click()
  await expect(page.locator(".limo-metal-ring").first()).toHaveAttribute("data-paused", "true")
  await expect(page.locator("output")).toHaveText(/已暂停/)
  await page.getByRole("button", { name: "发送消息" }).first().focus()
  await expect(page.getByRole("button", { name: "发送消息" }).first()).toBeFocused()
})

test("metal ring keeps a circular send control aligned in dark mode", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" })
  await page.goto("/#/components/MetalRing")
  await page.evaluate(() => {
    document.documentElement.dataset.limoTheme = "dark"
  })
  const wrapper = page.locator('.limo-metal-ring[data-shape="circle"]').first()
  const button = wrapper.getByRole("button", { name: "Send message" })
  await expect(button).toBeVisible()
  await expect
    .poll(() =>
      wrapper.evaluate((element) => {
        const control = element.querySelector("button")!.getBoundingClientRect()
        const ring = element.querySelector(".limo-metal-ring-effect")!.getBoundingClientRect()
        return Math.max(
          Math.abs(control.left - ring.left),
          Math.abs(control.right - ring.right),
          Math.abs(control.top - ring.top),
          Math.abs(control.bottom - ring.bottom),
        )
      }),
    )
    .toBeLessThan(4.5)
  await page.getByRole("button", { name: "Continue with Pro" }).first().focus()
  await expect(page.getByRole("button", { name: "Continue with Pro" }).first()).toBeFocused()
})
