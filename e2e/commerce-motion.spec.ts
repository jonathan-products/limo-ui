import { expect, test } from "@playwright/test"

test("invoice filters preserve focus and reverse between a table and empty results", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 850 })
  await page.goto("/#/components/InvoiceHistory")
  const content = page.locator(".limo-invoice-history > .limo-adaptive")
  const filter = page.getByRole("combobox", { name: "Invoice status" })
  await expect(content).toHaveAttribute("style", /height:/)
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page.addStyleTag({ content: ":root { --limo-duration: 3s }" })
  const initial = await content.evaluate((element) => element.getBoundingClientRect().height)
  await filter.focus()
  await filter.selectOption("void")
  await expect(content.getByRole("status")).toHaveText("No invoices match this status")
  await expect(filter).toBeFocused()
  await expect
    .poll(() =>
      content.evaluate((element, before) => {
        const transition = element
          .getAnimations()
          .find((a) => a instanceof CSSTransition && a.transitionProperty === "height")
        if (!transition) return false
        transition.pause()
        transition.currentTime = Number(transition.effect!.getTiming().duration) * 0.25
        const middle = element.getBoundingClientRect().height
        return middle < before && middle > element.firstElementChild!.getBoundingClientRect().height
      }, initial),
    )
    .toBe(true)
  await filter.selectOption("all")
  await expect(content.getByRole("rowheader")).toHaveCount(2)
  await expect
    .poll(() => content.evaluate((element) => element.getBoundingClientRect().height))
    .toBeCloseTo(initial, 0)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await filter.selectOption("paid")
  await expect(content).toHaveCSS("transition-duration", "0s")
  await expect(content.getByRole("rowheader")).toHaveText("INV-121")
  await expect(filter).toBeFocused()
})

test("payment selection stays native and billing amounts change without intermediate prices", async ({
  page,
}) => {
  await page.goto("/#/components/PaymentMethodPicker")
  const first = page.getByRole("radio", { name: /Visa/ })
  const second = page.getByRole("radio", { name: /Bank account/ })
  await first.press("ArrowDown")
  await expect(second).toBeChecked()
  await expect(second).toBeFocused()
  const selected = page.locator(".limo-payment-picker label[data-selected]")
  await expect(selected).toHaveCSS("transition-property", /border-color/)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(selected).toHaveCSS("transition-duration", "0s")
  await page.goto("/#/components/PricingTable")
  await page.getByRole("button", { name: "Yearly" }).press("Enter")
  await expect(page.getByText("$240", { exact: true })).toBeVisible()
  await expect(page.locator(".limo-commerce-price").first()).toHaveCSS("transition-duration", "0s")
})
